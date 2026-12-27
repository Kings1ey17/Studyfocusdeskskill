import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { GlassButton, GlassPill, LiquidGlassSurface } from '../components/glass/LiquidGlassSurface';
import { LiquidGlassDefs } from '../components/glass/LiquidGlassDefs';

describe('LiquidGlass UI primitives', () => {
  it('renders LiquidGlassSurface variants with semantic glass classes', () => {
    const { rerender } = render(
      <LiquidGlassSurface variant="frosted" data-testid="glass-panel">
        <span>Focus Panel</span>
      </LiquidGlassSurface>
    );
    const panel = screen.getByTestId('glass-panel');
    expect(panel).toHaveClass('lg-surface', 'lg-frosted', 'lg-refract-edge');

    rerender(
      <LiquidGlassSurface variant="elevated" refractionLens data-testid="glass-panel">
        <span>Elevated Modal</span>
      </LiquidGlassSurface>
    );
    expect(screen.getByTestId('glass-panel')).toHaveClass('lg-elevated', 'lg-refract-lens');
  });

  it('renders accessible GlassButton, GlassPill, and static SVG filter defs', () => {
    const { container } = render(
      <>
        <LiquidGlassDefs />
        <GlassButton variant="accent" aria-label="Start Pomodoro">
          Start
        </GlassButton>
        <GlassPill>25:00</GlassPill>
      </>
    );

    expect(screen.getByRole('button', { name: 'Start Pomodoro' })).toHaveAttribute('type', 'button');
    expect(screen.getByText('25:00')).toBeInTheDocument();
    expect(container.querySelector('#liquid-glass-refract')).not.toBeNull();
  });
});
