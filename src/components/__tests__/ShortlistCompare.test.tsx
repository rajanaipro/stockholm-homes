import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { CENTRALEN_DESTINATION } from '../../data/metro';
import { FALLBACK_POIS } from '../../data/fallbackPois';
import { SAMPLE_HOMES } from '../../data/sampleHomes';
import { CompareModal } from '../CompareModal';
import { ShortlistPanel } from '../ShortlistPanel';

describe('ShortlistPanel and CompareModal', () => {
  it('auto-detects Qasa from pasted listing URL and allows adding a home with picked coords', () => {
    const onAddHome = vi.fn();

    render(
      <ShortlistPanel
        homes={SAMPLE_HOMES}
        office={CENTRALEN_DESTINATION}
        maxCommuteMinutes={30}
        pois={FALLBACK_POIS}
        selectedHomeId={null}
        compareIds={[SAMPLE_HOMES[0].id, SAMPLE_HOMES[1].id]}
        onAddHome={onAddHome}
        onUpdateHome={vi.fn()}
        onDeleteHome={vi.fn()}
        onSelectHome={vi.fn()}
        onToggleCompare={vi.fn()}
        onOpenCompare={vi.fn()}
        onClearSamples={vi.fn()}
        onLoadSamples={vi.fn()}
        onShare={vi.fn()}
        onExportJson={vi.fn()}
        onImportJson={vi.fn()}
        onStartPickHome={vi.fn()}
        isPickingHome={false}
        pickedCoords={{ lat: 59.3108, lng: 18.023 }}
        onClearPickedCoords={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Add Home/i }));
    fireEvent.change(screen.getByPlaceholderText(/https:\/\/qasa\.se/i), {
      target: { value: 'https://qasa.se/p2/en/home/999' },
    });
    expect(screen.getByText(/Detected: Qasa/i)).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText(/Sunny 2-room/i), {
      target: { value: 'Sunny Liljeholmen Flat' },
    });
    fireEvent.change(screen.getByPlaceholderText(/e\.g\. 18500/i), {
      target: { value: '18500' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Save Home/i }));
    expect(onAddHome).toHaveBeenCalledTimes(1);
    expect(onAddHome.mock.calls[0][0].sourceSite).toBe('Qasa');
    expect(onAddHome.mock.calls[0][0].rentSek).toBe(18500);
  });

  it('CompareModal renders rent, SEK/sqm, commute breakdown, and nearest ICA/gym/salon', () => {
    render(
      <CompareModal
        isOpen={true}
        onClose={vi.fn()}
        homes={SAMPLE_HOMES.slice(0, 2)}
        office={CENTRALEN_DESTINATION}
        maxCommuteMinutes={30}
        pois={FALLBACK_POIS}
      />
    );

    expect(screen.getByText(/Side-by-Side Home Comparison/i)).toBeInTheDocument();
    expect(screen.getByText(/Sample: Waterfront 2-Room at Liljeholmskajen/i)).toBeInTheDocument();
    expect(screen.getByText(/Sample: Leafy 3-Room near Alvik/i)).toBeInTheDocument();
    expect(screen.getByText(/Nearest ICA/i)).toBeInTheDocument();
    expect(screen.getByText(/Nearest Gym/i)).toBeInTheDocument();
    expect(screen.getByText(/Nearest Salon/i)).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toHaveAttribute('aria-modal', 'true');
    expect(screen.getAllByRole('link', { name: /Safety Survey \(EN\)/i }).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Rationale:/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Home →/i).length).toBeGreaterThan(0);
  });

  it('CompareModal closes on Escape key', () => {
    const onClose = vi.fn();
    render(
      <CompareModal
        isOpen={true}
        onClose={onClose}
        homes={SAMPLE_HOMES.slice(0, 2)}
        office={CENTRALEN_DESTINATION}
        maxCommuteMinutes={30}
        pois={FALLBACK_POIS}
      />
    );
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
