import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { FALLBACK_POIS } from '../data/fallbackPois';
import { SAMPLE_HOMES } from '../data/sampleHomes';
import { encodeSharePayload } from '../lib/shortlist';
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

  it('opens the 6-step Guided Tour and steps through it', async () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Guided Tour/i }));
    expect(screen.getByText(/Step 1 of 6/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Next/i }));
    expect(screen.getByText(/Step 2 of 6/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Skip/i }));
    await waitFor(() => {
      expect(screen.queryByText(/Step 2 of 6/i)).not.toBeInTheDocument();
    });
  });

  it('opens Rental Sites & Sources panel docked on the right with drag handles', async () => {
    render(<App />);
    expect(screen.getByRole('separator', { name: /Resize left sidebar/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Rental Sites/i }));
    expect(await screen.findByText(/Qasa \(incl\. Blocket Bostad\)/i)).toBeInTheDocument();
    expect(screen.getByText('Samtrygg')).toBeInTheDocument();
    expect(screen.getByText(/Bostadsförmedlingen i Stockholm/i)).toBeInTheDocument();
    expect(screen.getByText(/Trygghetsmätningen/i)).toBeInTheDocument();
    expect(screen.getByRole('separator', { name: /Resize rental sites panel/i })).toBeInTheDocument();
  });

  it('shows non-destructive ShareBanner when opening a valid #share= link', async () => {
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
});
