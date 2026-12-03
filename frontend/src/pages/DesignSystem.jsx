import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Chip } from '../components/ui/Chip';
import { Card } from '../components/ui/Card';

const CORE_SWATCHES = [
  { name: 'Cream White', token: '--color-bg', hex: '#FAF7F2', note: 'Main canvas' },
  { name: 'Warm Paper', token: '--color-surface', hex: '#F2ECE2', note: 'Elevated surface' },
  { name: 'Card White', token: '--color-card', hex: '#FFFFFF', note: 'Crisp card fill' },
  { name: 'Espresso Ink', token: '--color-ink', hex: '#261F1A', note: 'Primary text' },
  { name: 'Muted Ink', token: '--color-muted', hex: '#685C53', note: 'Secondary meta' },
  { name: 'Saffron-Tomato', token: '--color-accent', hex: '#D94E28', note: 'Main accent' },
  { name: 'Fresh Green', token: '--color-green', hex: '#2E7D4F', note: 'Healthy & online' },
  { name: 'Soft Yellow', token: '--color-yellow', hex: '#E8A825', note: 'Turmeric highlight' },
];

const DISH_SWATCHES = [
  { name: 'Biryani', token: '--color-dish-biryani', hex: '#D97706', note: 'Saffron gold' },
  { name: 'Pizza', token: '--color-dish-pizza', hex: '#C83E2B', note: 'San Marzano red' },
  { name: 'Burger', token: '--color-dish-burger', hex: '#B45309', note: 'Brioche amber' },
  { name: 'Butter Chicken', token: '--color-dish-butter-chicken', hex: '#E05D2A', note: 'Makhani spice' },
  { name: 'Chicken 65', token: '--color-dish-chicken-65', hex: '#B91C1C', note: 'Kashmiri chili' },
  { name: 'Ramen', token: '--color-dish-ramen', hex: '#2F6B48', note: 'Nori & scallion' },
];

const SPACING_SCALE = [
  { label: '4px', token: '--space-4', px: 4 },
  { label: '8px', token: '--space-8', px: 8 },
  { label: '16px', token: '--space-16', px: 16 },
  { label: '24px', token: '--space-24', px: 24 },
  { label: '32px', token: '--space-32', px: 32 },
  { label: '48px', token: '--space-48', px: 48 },
  { label: '64px', token: '--space-64', px: 64 },
];

/**
 * Hidden style guide route ("/design").
 * Displays color tokens, typography scale, spacing, and interactive UI states.
 */
export function DesignSystem() {
  const [liveLoading, setLiveLoading] = useState(false);
  const [selectedChip, setSelectedChip] = useState('biryani');
  const [searchValue, setSearchValue] = useState('');

  const handleToggleLoading = () => {
    setLiveLoading(true);
    setTimeout(() => setLiveLoading(false), 1200);
  };

  return (
    <main className="min-h-screen bg-bg text-ink py-12">
      <div className="wrap flex flex-col gap-16">
        {/* Header */}
        <header className="flex flex-wrap items-end justify-between gap-6 border-b border-line pb-8">
          <div className="flex flex-col gap-3">
            <p className="text-[13px] font-medium text-muted">
              Hidden Style Guide · /design
            </p>
            <h1>Recipe Book Design System</h1>
            <p className="max-w-2xl text-[18px] text-muted">
              Warm culinary tokens, Bricolage Grotesque + Figtree type hierarchy, hairline cards, and calm motion primitives.
            </p>
          </div>
          <Link to="/" className="rb-btn rb-btn--secondary">
            Back to Entrance
          </Link>
        </header>

        {/* 1. Color Swatches */}
        <section className="flex flex-col gap-8">
          <div className="flex flex-col gap-2">
            <h2>Color Swatches</h2>
            <p className="text-muted">
              Neutral-first cream and espresso grounds paired with saffron-tomato, fresh green, soft yellow, and the 6 hero dish accents.
            </p>
          </div>

          <div className="flex flex-col gap-4">
            <h3 className="text-[20px]">Core Palette</h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {CORE_SWATCHES.map((swatch) => (
                <div
                  key={swatch.token}
                  className="overflow-hidden rounded-md border border-line bg-card"
                >
                  <div
                    className="h-24 w-full border-b border-line"
                    style={{ backgroundColor: swatch.hex }}
                  />
                  <div className="flex flex-col gap-1 p-4">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-medium text-ink">{swatch.name}</span>
                      <span className="text-[13px] text-muted">{swatch.hex}</span>
                    </div>
                    <code className="text-[12px] text-muted">{swatch.token}</code>
                    <span className="text-[13px] text-muted">{swatch.note}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <h3 className="text-[20px]">Six Hero Dish Accents</h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {DISH_SWATCHES.map((swatch) => (
                <div
                  key={swatch.token}
                  className="flex items-center gap-4 rounded-md border border-line bg-card p-4"
                >
                  <div
                    className="h-14 w-14 shrink-0 rounded-sm border border-line"
                    style={{ backgroundColor: swatch.hex }}
                  />
                  <div className="flex flex-col gap-0.5">
                    <span className="font-medium text-ink">{swatch.name}</span>
                    <code className="text-[12px] text-muted">{swatch.token}</code>
                    <span className="text-[13px] text-muted">
                      {swatch.hex} · {swatch.note}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 2. Typography */}
        <section className="flex flex-col gap-8 border-t border-line pt-12">
          <div className="flex flex-col gap-2">
            <h2>Typography Scale</h2>
            <p className="text-muted">
              Display: Bricolage Grotesque (weight 500, tight tracking). Body &amp; UI: Figtree (weights 400 and 500).
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Display Font Sizes */}
            <Card className="flex flex-col gap-6">
              <span className="text-[13px] font-medium text-muted">
                Display Font — Bricolage Grotesque
              </span>
              <div className="flex flex-col gap-6 divide-y divide-line">
                <div className="flex flex-col gap-1 pt-2 first:pt-0">
                  <span className="text-[13px] text-muted">H1 · clamp(38px → 72px)</span>
                  <h1>Hyderabadi Dum Biryani</h1>
                </div>
                <div className="flex flex-col gap-1 pt-4">
                  <span className="text-[13px] text-muted">H2 · clamp(30px → 48px)</span>
                  <h2>Cook every step with calm precision</h2>
                </div>
                <div className="flex flex-col gap-1 pt-4">
                  <span className="text-[13px] text-muted">H3 · clamp(22px → 28px)</span>
                  <h3>Normal and low-oil versions side by side</h3>
                </div>
              </div>
            </Card>

            {/* Body Font Sizes */}
            <Card className="flex flex-col gap-6">
              <span className="text-[13px] font-medium text-muted">
                Body &amp; UI Font — Figtree
              </span>
              <div className="flex flex-col gap-5 divide-y divide-line">
                <div className="flex flex-col gap-1 pt-2 first:pt-0">
                  <span className="text-[13px] text-muted">Lead · 18px / 1.5</span>
                  <p className="text-[18px] leading-relaxed text-ink">
                    Pick a dish, open the 3D recipe book, and ask the tutor any cooking question while you prep.
                  </p>
                </div>
                <div className="flex flex-col gap-1 pt-4">
                  <span className="text-[13px] text-muted">Card Title · 18px / 500</span>
                  <p className="text-[18px] font-medium leading-snug text-ink">
                    Slow-simmered saffron rice layered with spiced chicken
                  </p>
                </div>
                <div className="flex flex-col gap-1 pt-4">
                  <span className="text-[13px] text-muted">Body · 16px / 1.55</span>
                  <p className="text-[16px] leading-relaxed text-ink">
                    Soak aged basmati rice for 30 minutes before parboiling with whole cardamom, bay leaf, and cloves.
                  </p>
                </div>
                <div className="flex flex-col gap-1 pt-4">
                  <span className="text-[13px] text-muted">Small · 14px / 1.5</span>
                  <p className="text-[14px] text-muted">
                    Prep 25 min · Cook 45 min · Nutrition values are estimates and not medical advice.
                  </p>
                </div>
                <div className="flex flex-col gap-1 pt-4">
                  <span className="text-[13px] text-muted">Label · 13px / 500</span>
                  <p className="text-[13px] font-medium text-ink">
                    Healthy swap: ghee reduced from 4 tbsp to 1 tbsp
                  </p>
                </div>
              </div>
            </Card>
          </div>
        </section>

        {/* 3. Buttons */}
        <section className="flex flex-col gap-8 border-t border-line pt-12">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-col gap-2">
              <h2>Buttons</h2>
              <p className="text-muted">
                Primary, secondary, and ghost buttons (44px height) shown across rest, hover, focus, and loading states.
              </p>
            </div>
            <Button
              variant="secondary"
              loading={liveLoading}
              onClick={handleToggleLoading}
            >
              {liveLoading ? 'Simulating load...' : 'Test live loading state'}
            </Button>
          </div>

          <Card className="overflow-x-auto">
            <div className="grid min-w-[640px] grid-cols-5 items-center gap-4 text-[13px] font-medium text-muted pb-4 border-b border-line">
              <span>Variant</span>
              <span>Rest (Interactive)</span>
              <span>Hover State</span>
              <span>Focus State</span>
              <span>Loading State</span>
            </div>

            {(['primary', 'secondary', 'ghost']).map((variant) => (
              <div
                key={variant}
                className="grid min-w-[640px] grid-cols-5 items-center gap-4 border-b border-line py-5 last:border-b-0 last:pb-0"
              >
                <span className="font-medium capitalize text-ink">{variant}</span>
                <div>
                  <Button variant={variant} loading={liveLoading}>
                    Open recipe
                  </Button>
                </div>
                <div>
                  <Button variant={variant} previewState="hover">
                    Open recipe
                  </Button>
                </div>
                <div>
                  <Button variant={variant} previewState="focus">
                    Open recipe
                  </Button>
                </div>
                <div>
                  <Button variant={variant} loading>
                    Opening...
                  </Button>
                </div>
              </div>
            ))}
          </Card>
        </section>

        {/* 4. Inputs */}
        <section className="flex flex-col gap-8 border-t border-line pt-12">
          <div className="flex flex-col gap-2">
            <h2>Inputs</h2>
            <p className="text-muted">
              44px fields with visible labels above, subtle hairline hover, instant focus halo, and inline loading state.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <Card>
              <Input
                label="Rest (Interactive)"
                placeholder="Search biryani, ramen, paneer..."
                value={searchValue}
                onChange={(e) => setSearchValue(e.target.value)}
                hint="Try typing or focusing this field."
              />
            </Card>
            <Card>
              <Input
                label="Hover State"
                previewState="hover"
                defaultValue="Butter chicken"
                readOnly
              />
            </Card>
            <Card>
              <Input
                label="Focus State"
                previewState="focus"
                defaultValue="Chicken 65"
                readOnly
              />
            </Card>
            <Card>
              <Input
                label="Loading State"
                loading
                defaultValue="Searching 120 recipes..."
                readOnly
              />
            </Card>
          </div>
        </section>

        {/* 5. Chips */}
        <section className="flex flex-col gap-8 border-t border-line pt-12">
          <div className="flex flex-col gap-2">
            <h2>Chips</h2>
            <p className="text-muted">
              Pill tags for dish filters and tutor prompts across interactive, hover, focus, and loading states.
            </p>
          </div>

          <Card className="flex flex-col gap-6">
            <div className="flex flex-wrap items-center gap-3">
              <span className="w-28 text-[13px] font-medium text-muted">Interactive</span>
              {['biryani', 'ramen', 'healthy'].map((key) => (
                <Chip
                  key={key}
                  selected={selectedChip === key}
                  onClick={() => setSelectedChip(key)}
                >
                  {key === 'biryani'
                    ? 'Biryani'
                    : key === 'ramen'
                      ? 'Ramen'
                      : 'Low-oil version'}
                </Chip>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3 border-t border-line pt-5">
              <span className="w-28 text-[13px] font-medium text-muted">All States</span>
              <Chip>Rest</Chip>
              <Chip previewState="hover">Hover</Chip>
              <Chip previewState="focus">Focus</Chip>
              <Chip selected>Selected</Chip>
              <Chip loading>Loading</Chip>
            </div>
          </Card>
        </section>

        {/* 6. Cards */}
        <section className="flex flex-col gap-8 border-t border-line pt-12">
          <div className="flex flex-col gap-2">
            <h2>Cards</h2>
            <p className="text-muted">
              Crisp 1px hairline at rest, gentle 2px lift on hover, instant focus outline, and skeleton loading state.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
            <Card interactive accentColor="var(--color-dish-biryani)">
              <div className="flex flex-col gap-2 pt-2">
                <span className="text-[13px] font-medium text-muted">Rest (Interactive)</span>
                <h3 className="text-[18px] font-medium">Hyderabadi Biryani</h3>
                <p className="text-[14px] text-muted">
                  45 min · Normal &amp; low-ghee versions
                </p>
              </div>
            </Card>

            <Card
              interactive
              previewState="hover"
              accentColor="var(--color-dish-pizza)"
            >
              <div className="flex flex-col gap-2 pt-2">
                <span className="text-[13px] font-medium text-muted">Hover State</span>
                <h3 className="text-[18px] font-medium">Neapolitan Pizza</h3>
                <p className="text-[14px] text-muted">
                  2px lift with whisper shadow on hover
                </p>
              </div>
            </Card>

            <Card
              interactive
              previewState="focus"
              accentColor="var(--color-dish-ramen)"
            >
              <div className="flex flex-col gap-2 pt-2">
                <span className="text-[13px] font-medium text-muted">Focus State</span>
                <h3 className="text-[18px] font-medium">Miso Chicken Ramen</h3>
                <p className="text-[14px] text-muted">
                  Instant 2px saffron-tomato outline
                </p>
              </div>
            </Card>

            <Card loading accentColor="var(--color-dish-butter-chicken)" />
          </div>
        </section>

        {/* 7. Spacing Scale */}
        <section className="flex flex-col gap-6 border-t border-line pt-12 pb-8">
          <div className="flex flex-col gap-2">
            <h2>Spacing &amp; Motion Tokens</h2>
            <p className="text-muted">
              4px base grid (4, 8, 16, 24, 32, 48, 64) and standard 300ms / 600ms ease-out transitions.
            </p>
          </div>

          <Card className="flex flex-col gap-4">
            {SPACING_SCALE.map((item) => (
              <div key={item.token} className="flex items-center gap-4">
                <code className="w-24 text-[13px] text-muted">{item.token}</code>
                <div
                  className="h-4 rounded-xs bg-accent"
                  style={{ width: `${item.px * 3}px` }}
                />
                <span className="text-[13px] font-medium text-ink">{item.label}</span>
              </div>
            ))}
          </Card>
        </section>
      </div>
    </main>
  );
}
