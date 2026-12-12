import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { FormattedAssistantText } from '../FormattedAssistantText';

describe('FormattedAssistantText', () => {
  it('renders markdown elements as rich UI without leaving raw markdown syntax', () => {
    const sample = [
      '### Alvik Overview',
      'Alvik connects **Green Line** (`T17`) and *Tvärbanan*.',
      '- Fast commute to [T-Centralen](https://sl.se)',
      '- Sheltered platform',
      '1. First option',
      '2. Second option',
      '**streaming partial',
    ].join('\n');

    const { container } = render(<FormattedAssistantText text={sample} />);

    expect(screen.getByText('Alvik Overview')).toBeInTheDocument();
    expect(screen.getByText('Green Line').tagName).toBe('STRONG');
    expect(screen.getByText('Tvärbanan').tagName).toBe('EM');
    expect(screen.getByText('T17')).toBeInTheDocument();

    const link = screen.getByRole('link', { name: 'T-Centralen' });
    expect(link).toHaveAttribute('href', 'https://sl.se');

    expect(container.querySelectorAll('ul li')).toHaveLength(2);
    expect(container.querySelectorAll('ol li')).toHaveLength(2);

    const renderedText = container.textContent ?? '';
    expect(renderedText).not.toContain('**');
    expect(renderedText).not.toContain('###');
    expect(renderedText).not.toContain('`');
    expect(renderedText).not.toContain('](');
  });
});
