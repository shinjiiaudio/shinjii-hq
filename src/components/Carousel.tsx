import { Children, cloneElement, isValidElement, useRef, useState, type ReactElement, type ReactNode } from 'react';

/**
 * Horizontally snapping card row with page dots. Inactive cards dim.
 * `onIndexChange` reports the card in view.
 */
export function Carousel({ children, label, onIndexChange }: { children: ReactNode; label: string; onIndexChange?: (i: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const items = Children.toArray(children).filter(isValidElement) as ReactElement[];

  const onScroll = () => {
    const el = ref.current;
    if (!el) return;
    const first = el.children[0] as HTMLElement | undefined;
    const step = first ? first.offsetWidth + 10 : 1;
    const i = Math.max(0, Math.min(items.length - 1, Math.round(el.scrollLeft / step)));
    if (i !== index) {
      setIndex(i);
      onIndexChange?.(i);
    }
  };

  const goTo = (i: number) => {
    const el = ref.current;
    const child = el?.children[i] as HTMLElement | undefined;
    if (el && child) el.scrollTo({ left: child.offsetLeft - 18, behavior: 'smooth' });
  };

  return (
    <>
      <div ref={ref} className="carousel" onScroll={onScroll} aria-label={label} role="region">
        {items.map((child, i) => cloneElement(child, { key: i, 'data-active': String(i === index) }))}
      </div>
      <div className="carousel-dots">
        {items.map((_, i) => (
          <button key={i} type="button" aria-label={`Card ${i + 1}`} aria-current={i === index} onClick={() => goTo(i)} />
        ))}
      </div>
    </>
  );
}
