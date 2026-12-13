import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { CENTRALEN_DESTINATION } from '../../data/metro';
import { FALLBACK_POIS } from '../../data/fallbackPois';
import { AssistantPanel } from '../AssistantPanel';

describe('AssistantPanel', () => {
  it('shows Disabled state with a single device-matched download button and triggers map sync on ask', () => {
    const onApplyActions = vi.fn();
    render(
      <AssistantPanel
        isOpen={true}
        onClose={vi.fn()}
        office={CENTRALEN_DESTINATION}
        maxCommuteMinutes={30}
        pois={FALLBACK_POIS}
        liveWeather={null}
        selectedNeighborhoodIds={[]}
        onApplyActions={onApplyActions}
        onUndoLastView={vi.fn()}
        canUndoView={false}
      />
    );

    const pillBtn = screen.getByRole('button', { name: /Local AI & Data: Disabled/i });
    expect(pillBtn).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('button', { name: /Download Local AI/i })).not.toBeInTheDocument();

    fireEvent.click(pillBtn);
    expect(pillBtn).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('button', { name: /Download Local AI/i })).toBeInTheDocument();
    // Should not offer any model dropdown/choice
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();

    fireEvent.click(pillBtn);
    expect(pillBtn).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(screen.getByRole('button', { name: 'Hornstull station exits & amenities' }));

    expect(onApplyActions).toHaveBeenCalledTimes(1);
    expect(onApplyActions.mock.calls[0][0].focusNeighborhoodIds).toEqual(['hornstull']);
    expect(screen.getAllByText(/Instant Lookup/i).length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText(/Station: Hornstull/i)).toBeInTheDocument();
  });

  it('shows Compare filtered areas chip when 2+ filtered suburbs exist and triggers multi-suburb compare', () => {
    const onApplyActions = vi.fn();
    render(
      <AssistantPanel
        isOpen={true}
        onClose={vi.fn()}
        office={CENTRALEN_DESTINATION}
        maxCommuteMinutes={30}
        pois={FALLBACK_POIS}
        liveWeather={null}
        selectedNeighborhoodIds={[]}
        filteredNeighborhoodIds={['alvik', 'sundbyberg', 'hornstull']}
        hasActiveSuburbFilter={true}
        onApplyActions={onApplyActions}
        onUndoLastView={vi.fn()}
        canUndoView={false}
      />
    );

    const compareBtn = screen.getByRole('button', { name: 'Compare 3 filtered areas' });
    fireEvent.click(compareBtn);

    expect(onApplyActions).toHaveBeenCalledTimes(1);
    expect(onApplyActions.mock.calls[0][0].focusNeighborhoodIds).toHaveLength(3);
    expect(screen.getByText(/Quick Comparison \(3 suburbs\)/i)).toBeInTheDocument();
  });
});
