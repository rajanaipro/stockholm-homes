import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { FALLBACK_POIS } from '../data/fallbackPois';
import { SAMPLE_HOMES } from '../data/sampleHomes';
import { encodeSharePayload } from '../lib/shortlist';
import { LanguageProvider } from '../i18n/LanguageContext';
import '../components/AssistantPanel';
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

  it('defaults to light theme and toggles between light and dark themes', { timeout: 20000 }, async () => {
    render(<App />);
    expect(document.documentElement.dataset.theme).toBe('light');

    const toggleBtn = screen.getByRole('button', { name: /Switch to dark theme/i });
    fireEvent.click(toggleBtn);
    await waitFor(() => {
      expect(document.documentElement.dataset.theme).toBe('dark');
    });
  });

  it('opens the 9-step Guided Tour and steps through it', { timeout: 25000 }, async () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Guided Tour/i }));
    expect(await screen.findByText(/Step 1 of 9/i, {}, { timeout: 5000 })).toBeInTheDocument();

    const getTourDialog = () => document.querySelector('[role="dialog"]') as HTMLElement;
    fireEvent.click(within(getTourDialog()).getByRole('button', { name: /Next/i }));
    expect(screen.getByText(/Step 2 of 9/i)).toBeInTheDocument();

    for (let i = 2; i < 6; i++) {
      fireEvent.click(within(getTourDialog()).getByRole('button', { name: /Next/i }));
    }
    expect(screen.getByText(/Step 6 of 9/i)).toBeInTheDocument();
    expect(screen.getByText(/3D Suburb Flyby/i)).toBeInTheDocument();

    fireEvent.click(within(getTourDialog()).getByRole('button', { name: /Skip/i }));
    await waitFor(() => {
      expect(screen.queryByText(/Step 6 of 9/i)).not.toBeInTheDocument();
    });
  });

  it('opens Rental Sites & Sources panel docked on the right with drag handles', { timeout: 15000 }, async () => {
    render(<App />);
    expect(screen.getByRole('separator', { name: /Resize left sidebar/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Rental Sites/i }));
    expect(await screen.findByText(/Qasa \(incl\. Blocket Bostad\)/i, {}, { timeout: 5000 })).toBeInTheDocument();
    expect(screen.getAllByText('Samtrygg').length).toBeGreaterThan(0);
    expect(screen.getByText(/Bostadsförmedlingen i Stockholm/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Trygghetsmätningen/i).length).toBeGreaterThan(0);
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
      screen.getByText(
        'Stockholm explorer for residents, expats and visitors. This app is based on open data sources.'
      )
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'SV' }));

    expect(
      await screen.findByText(
        'Stockholmsguide för boende, nyinflyttade och besökare. Baserad på öppna datakällor.'
      )
    ).toBeInTheDocument();
    expect(window.localStorage.getItem('stockholm_explorer_lang')).toBe('sv');
    expect(document.documentElement.lang).toBe('sv');
    expect(screen.getByRole('tab', { name: /Stadsdelar/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Guidad tur/i }));
    expect(await screen.findByText(/Steg 1 av 9/i, {}, { timeout: 5000 })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'EN' }));
    expect(
      await screen.findByText(
        'Stockholm explorer for residents, expats and visitors. This app is based on open data sources.'
      )
    ).toBeInTheDocument();
    expect(window.localStorage.getItem('stockholm_explorer_lang')).toBe('en');
  });

  it('AND-filters suburbs, syncs top filters bidirectionally on multi-select, and shows toast updates', { timeout: 120000 }, async () => {
    render(
      <LanguageProvider>
        <App />
      </LanguageProvider>
    );

    // 1. Municipality filter triggers simple floating toast and cross-highlights other filters
    fireEvent.click(screen.getByRole('button', { name: 'Filter by municipality' }));
    fireEvent.click(screen.getByLabelText(/Solna/i));
    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent('5 of 91 suburbs');
    });
    expect(screen.getByRole('button', { name: 'Filter by transit' })).toHaveTextContent(
      /Red North, Blue Line/
    );
    expect(
      screen.getByRole('button', { name: 'Filter by number of interchanges' })
    ).toHaveTextContent('Direct (0)');

    // 2. Driving distance filter AND-combines and updates floating toast
    fireEvent.click(screen.getByRole('button', { name: 'Filter by driving distance' }));
    fireEvent.click(screen.getByLabelText(/6–10 km/));
    expect(screen.getByRole('status')).toHaveTextContent('4 of 91 suburbs');

    // Clear filters and switch to Suburbs tab
    fireEvent.click(screen.getByLabelText(/6–10 km/));
    fireEvent.click(screen.getByRole('button', { name: 'Filter by municipality' }));
    fireEvent.click(screen.getByLabelText(/Solna/i));
    fireEvent.click(screen.getByRole('tab', { name: /Suburbs/i }));

    // 3. Selecting 2 suburbs from cards updates Transit, Municipality, Time, and Driving filters + toast
    fireEvent.click(screen.getByTitle('Toggle Vasastan'));
    fireEvent.click(screen.getByTitle('Toggle Solna centrum'));

    expect(screen.getByRole('button', { name: 'Filter by transit' })).toHaveTextContent(
      /Inner City.*Blue Line/
    );
    expect(screen.getByRole('button', { name: 'Filter by municipality' })).toHaveTextContent(
      /2 selected/
    );
    expect(screen.getByRole('button', { name: 'Filter by time to T-Centralen' })).not.toHaveTextContent(
      'Any time'
    );
    expect(screen.getByRole('button', { name: 'Filter by driving distance' })).not.toHaveTextContent(
      'Any distance'
    );
    expect(screen.getByRole('status')).toHaveTextContent('2 of 91 suburbs selected');

    // 4. Clearing selected suburbs also clears all suburb filters
    const areasPanel = document.querySelector('[data-tour="areas-panel"]') as HTMLElement;
    fireEvent.click(within(areasPanel).getByRole('button', { name: 'Clear' }));
    expect(screen.getByRole('button', { name: 'Filter by transit' })).toHaveTextContent('All');
    expect(screen.getByRole('button', { name: 'Filter by municipality' })).toHaveTextContent('All');
    expect(screen.getByRole('button', { name: 'Filter by time to T-Centralen' })).toHaveTextContent(
      'Any time'
    );
    expect(screen.getByRole('button', { name: 'Filter by driving distance' })).toHaveTextContent(
      /Any/i
    );
    expect(screen.getByRole('tab', { name: /Suburbs \(91\)/i })).toBeInTheDocument();

    // 5. Safety score filter AND-filters suburbs and updates floating toast
    fireEvent.click(screen.getByRole('button', { name: 'Filter by safety score' }));
    fireEvent.click(screen.getByLabelText(/Consistently Calm/));
    expect(screen.getByRole('status')).toHaveTextContent('40 of 91 suburbs');
    expect(screen.getByRole('tab', { name: /Suburbs \(40\)/i })).toBeInTheDocument();

    // 6. Outside "Clear filters" button resets active filters back to all 91 suburbs
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(screen.getByRole('tab', { name: /Suburbs \(91\)/i })).toBeInTheDocument();

    // 7. Interchanges filter narrows suburbs and updates toast; floating Config popover shows Rent Search Config
    fireEvent.click(screen.getByRole('button', { name: 'Filter by number of interchanges' }));
    fireEvent.click(screen.getByLabelText(/Direct \(0\)/));
    expect(screen.getByRole('status')).toHaveTextContent('78 of 91 suburbs');
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));

    fireEvent.click(screen.getByRole('button', { name: 'Config' }));
    expect(screen.getByText('(for rental sites only)')).toBeInTheDocument();

    // 8. Focusing a suburb via Ask AI cross-highlights its matching facets on top filters
    fireEvent.click(screen.getByRole('button', { name: /Ask AI/i }));
    fireEvent.click(
      await screen.findByText(/Gyms near Alvik/i, {}, { timeout: 20000 })
    );
    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent('1 of 91 suburbs selected');
    });
    expect(screen.getByRole('button', { name: 'Filter by transit' })).toHaveTextContent('Green West');
    expect(screen.getByRole('button', { name: 'Filter by municipality' })).toHaveTextContent(
      'Stockholms stad'
    );
    expect(screen.getByRole('button', { name: 'Filter by safety score' })).toHaveTextContent(
      'Consistently Calm'
    );
  });
});
