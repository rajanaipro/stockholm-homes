import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { FALLBACK_POIS } from '../data/fallbackPois';
import { SAMPLE_HOMES } from '../data/sampleHomes';
import { encodeSharePayload } from '../lib/shortlist';
import { LanguageProvider } from '../i18n/LanguageContext';
import App from '../App';

vi.mock('../components/StockholmMap', () => ({
  StockholmMap: () => <div data-testid="mock-stockholm-map">Map</div>,
}));

vi.mock('../lib/overpass', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/overpass')>();
  return {
    ...actual,
    fetchPoisWithFallback: vi.fn().mockResolvedValue({
      pois: FALLBACK_POIS,
      usedFallback: true,
    }),
  };
});

describe('App integration', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.location.hash = '';
    document.documentElement.removeAttribute('data-theme');
  });

  it('defaults to light theme and toggles between light and dark themes', async () => {
    render(<App />);
    expect(document.documentElement.dataset.theme).toBe('light');

    const toggleBtn = screen.getByRole('button', { name: /Switch to dark theme/i });
    fireEvent.click(toggleBtn);
    await waitFor(() => {
      expect(document.documentElement.dataset.theme).toBe('dark');
    });
  });

  it('opens the 8-step Guided Tour and steps through it', { timeout: 15000 }, async () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Guided Tour/i }));
    expect(screen.getByText(/Step 1 of 8/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Next/i }));
    expect(screen.getByText(/Step 2 of 8/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Skip/i }));
    await waitFor(() => {
      expect(screen.queryByText(/Step 2 of 8/i)).not.toBeInTheDocument();
    });
  });

  it('opens Rental Sites & Sources panel docked on the right with drag handles', { timeout: 15000 }, async () => {
    render(<App />);
    expect(screen.getByRole('separator', { name: /Resize left sidebar/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Rental Sites/i }));
    expect(await screen.findByText(/Qasa \(incl\. Blocket Bostad\)/i)).toBeInTheDocument();
    expect(screen.getByText('Samtrygg')).toBeInTheDocument();
    expect(screen.getByText(/Bostadsförmedlingen i Stockholm/i)).toBeInTheDocument();
    expect(screen.getByText(/Trygghetsmätningen/i)).toBeInTheDocument();
    expect(screen.getByRole('separator', { name: /Resize right panel/i })).toBeInTheDocument();
  });

  it('shows non-destructive ShareBanner when opening a valid #share= link', { timeout: 15000 }, async () => {
    const encoded = encodeSharePayload({
      homes: [SAMPLE_HOMES[0]],
      maxCommuteMinutes: 25,
    });
    window.location.hash = `#share=${encoded}`;

    render(<App />);
    expect(await screen.findByText(/Shared shortlist ready/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Merge into my list/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Replace my list/i })).toBeInTheDocument();
    expect(screen.getByRole('tablist')).toBeInTheDocument();
  });

  it('switches UI between English and Swedish and persists selection', { timeout: 15000 }, async () => {
    render(
      <LanguageProvider>
        <App />
      </LanguageProvider>
    );

    expect(
      screen.getByText('Stockholm explorer for residents, expats and visitors.')
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'SV' }));

    expect(
      await screen.findByText('Stockholmsguide för boende, nyinflyttade och besökare.')
    ).toBeInTheDocument();
    expect(window.localStorage.getItem('stockholm_explorer_lang')).toBe('sv');
    expect(document.documentElement.lang).toBe('sv');
    expect(screen.getByRole('tab', { name: /Utforska/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Guidad tur/i }));
    expect(screen.getByText(/Steg 1 av 8/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'EN' }));
    expect(
      await screen.findByText('Stockholm explorer for residents, expats and visitors.')
    ).toBeInTheDocument();
    expect(window.localStorage.getItem('stockholm_explorer_lang')).toBe('en');
  });
});
