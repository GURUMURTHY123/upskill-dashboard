import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { StatusBadge, type Status } from './Badge';
import { ProgressBar } from './ProgressBar';
import { Sparkline } from './Sparkline';
import { week } from '@/test/fixtures';

describe('StatusBadge: never colour alone', () => {
  const labels: Array<[Status, string]> = [
    ['completed', 'Completed'],
    ['on-track', 'On track'],
    ['at-risk', 'At risk'],
    ['idle', 'Not started'],
    ['locked', 'Locked'],
  ];
  it.each(labels)('%s shows a word and an icon', (status, label) => {
    const { container } = render(<StatusBadge status={status} />);
    expect(screen.getByText(label)).toBeInTheDocument();
    expect(container.querySelector('svg')).toBeInTheDocument();
  });
});

describe('ProgressBar', () => {
  it('exposes its value to assistive technology', () => {
    render(<ProgressBar value={83} label="JavaScript progress" />);
    expect(screen.getByRole('progressbar', { name: 'JavaScript progress' })).toHaveAttribute(
      'aria-valuenow',
      '83',
    );
  });
  it('clamps nonsense values', () => {
    render(<ProgressBar value={140} label="over" />);
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100');
  });
});

describe('Sparkline', () => {
  it('draws seven bars and describes the week in words', () => {
    const { container } = render(<Sparkline buckets={week([1, 0, 2, 0, 0, 1, 0])} />);
    expect(container.querySelectorAll('rect')).toHaveLength(7);
    const label = screen.getByRole('img').getAttribute('aria-label') ?? '';
    expect(label).toMatch(/last 7 days/);
    expect(label).toMatch(/Wed 1/); // 30 Sep 2026 is a Wednesday
    expect(label).toMatch(/Fri 2/); // 2 Oct 2026
  });
  it('still draws a stub for a quiet day, so the week reads as a week', () => {
    const { container } = render(<Sparkline buckets={week([])} />);
    expect(container.querySelectorAll('rect')).toHaveLength(7);
    expect(
      [...container.querySelectorAll('rect')].every((r) => r.getAttribute('height') === '3'),
    ).toBe(true);
  });
});
