import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ThemeProvider, useTheme } from './ThemeProvider';

function ThemeControls() {
  const { preference, resolvedTheme, setPreference } = useTheme();
  return (
    <div>
      <p>{`${preference}:${resolvedTheme}`}</p>
      <button onClick={() => setPreference('dark')}>Choose dark</button>
      <button onClick={() => setPreference('system')}>Use system</button>
    </div>
  );
}

describe('ThemeProvider', () => {
  afterEach(() => {
    delete document.documentElement.dataset.theme;
    localStorage.clear();
  });

  it('persists an explicit theme and restores the system preference when requested', () => {
    render(
      <ThemeProvider>
        <ThemeControls />
      </ThemeProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Choose dark' }));
    expect(screen.getByText('dark:dark')).toBeInTheDocument();
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
    expect(localStorage.getItem('upskill.theme')).toBe('dark');

    fireEvent.click(screen.getByRole('button', { name: 'Use system' }));
    expect(screen.getByText(/system:/)).toBeInTheDocument();
    expect(document.documentElement).not.toHaveAttribute('data-theme');
    expect(localStorage.getItem('upskill.theme')).toBeNull();
  });

  it('restores a saved theme on mount', () => {
    localStorage.setItem('upskill.theme', 'dark');
    render(
      <ThemeProvider>
        <ThemeControls />
      </ThemeProvider>,
    );

    expect(screen.getByText('dark:dark')).toBeInTheDocument();
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
  });
});
