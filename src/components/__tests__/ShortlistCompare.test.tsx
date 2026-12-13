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
        selectedHomeIds={[]}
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
    fireEvent.change(screen.getByPlaceholderText(/Samtrygg, Qasa, Residensportalen/i), {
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

  it('allows updating home name (map label) and notes on a saved card and clicking Save', () => {
    const onUpdateHome = vi.fn();
    render(
      <ShortlistPanel
        homes={[SAMPLE_HOMES[0]]}
        office={CENTRALEN_DESTINATION}
        maxCommuteMinutes={30}
        pois={FALLBACK_POIS}
        selectedHomeIds={[]}
        compareIds={[]}
        onAddHome={vi.fn()}
        onUpdateHome={onUpdateHome}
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
        pickedCoords={null}
        onClearPickedCoords={vi.fn()}
      />
    );

    const nameInput = screen.getByPlaceholderText(/Sunny Södermalm/i);
    const notesInput = screen.getByPlaceholderText(/Pros, cons, balcony/i);
    fireEvent.change(nameInput, { target: { value: 'My Top Pick' } });
    fireEvent.change(notesInput, { target: { value: 'Great balcony view' } });

    const saveBtn = screen.getByRole('button', { name: /^Save$/i });
    expect(saveBtn).toBeEnabled();
    fireEvent.click(saveBtn);

    expect(onUpdateHome).toHaveBeenCalledTimes(1);
    expect(onUpdateHome.mock.calls[0][0].customName).toBe('My Top Pick');
    expect(onUpdateHome.mock.calls[0][0].notes).toBe('Great balcony view');
  });

  it('uses the listing checkbox for map selection and enables Compare when 2+ homes are selected', () => {
    const onSelectHome = vi.fn();
    render(
      <ShortlistPanel
        homes={SAMPLE_HOMES.slice(0, 2)}
        office={CENTRALEN_DESTINATION}
        maxCommuteMinutes={30}
        pois={FALLBACK_POIS}
        selectedHomeIds={[SAMPLE_HOMES[0].id, SAMPLE_HOMES[1].id]}
        compareIds={[SAMPLE_HOMES[0].id, SAMPLE_HOMES[1].id]}
        onAddHome={vi.fn()}
        onUpdateHome={vi.fn()}
        onDeleteHome={vi.fn()}
        onSelectHome={onSelectHome}
        onToggleCompare={onSelectHome}
        onOpenCompare={vi.fn()}
        onClearSamples={vi.fn()}
        onLoadSamples={vi.fn()}
        onShare={vi.fn()}
        onExportJson={vi.fn()}
        onImportJson={vi.fn()}
        onStartPickHome={vi.fn()}
        isPickingHome={false}
        pickedCoords={null}
        onClearPickedCoords={vi.fn()}
      />
    );

    const checkboxes = screen.getAllByRole('button', {
      name: /Show on map & select to compare/i,
    });
    expect(checkboxes).toHaveLength(2);
    fireEvent.click(checkboxes[0]);
    expect(onSelectHome).toHaveBeenCalledWith(SAMPLE_HOMES[0].id);

    expect(screen.getByRole('button', { name: /Compare \(2\)/i })).toBeEnabled();

    const toolbar = screen.getByTestId('shortlist-action-toolbar');
    expect(toolbar).toHaveClass('sticky', 'top-0');

    const streetViewLinks = screen.getAllByRole('link', { name: /Street View/i });
    expect(streetViewLinks).toHaveLength(2);
    expect(streetViewLinks[0]).toHaveAttribute(
      'href',
      expect.stringContaining('https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=')
    );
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
    expect(screen.getByText(/Södermalm - 2rok/i)).toBeInTheDocument();
    expect(screen.getByText(/Stuckatörvägen, Stockholm/i)).toBeInTheDocument();
    expect(screen.getByText(/Nearest ICA/i)).toBeInTheDocument();
    expect(screen.getByText(/Nearest Gym/i)).toBeInTheDocument();
    expect(screen.getByText(/Nearest Salon/i)).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toHaveAttribute('aria-modal', 'true');
    expect(screen.getAllByRole('link', { name: /Safety Survey \(EN\)/i }).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Rationale:/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Home →/i).length).toBeGreaterThan(0);

    const compareStreetViewLinks = screen.getAllByRole('link', { name: /Street View/i });
    expect(compareStreetViewLinks).toHaveLength(2);
    expect(compareStreetViewLinks[0]).toHaveAttribute(
      'href',
      expect.stringContaining('https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=')
    );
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
