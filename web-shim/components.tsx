import React, { useEffect, useRef } from 'react';

export interface ViewProps extends React.HTMLAttributes<HTMLDivElement> {
  children?: React.ReactNode;
}

export const View: React.FC<ViewProps> = ({ children, onClick, style, ...rest }) => (
  <div
    onClick={onClick}
    role={onClick ? (rest.role ?? 'button') : rest.role}
    tabIndex={onClick ? (rest.tabIndex ?? 0) : rest.tabIndex}
    style={onClick ? { cursor: 'pointer', ...style } : style}
    {...rest}
  >
    {children}
  </div>
);

export interface TextProps extends React.HTMLAttributes<HTMLSpanElement> {
  children?: React.ReactNode;
  selectable?: boolean;
}

export const Text: React.FC<TextProps> = ({ children, selectable: _selectable, ...rest }) => (
  <span {...rest}>{children}</span>
);

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children?: React.ReactNode;
  plain?: boolean;
  'hide-border'?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  plain: _plain,
  'hide-border': _hideBorder,
  type = 'button',
  ...rest
}) => (
  <button type={type} {...rest}>
    {children}
  </button>
);

export interface ScrollViewProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onScroll'> {
  children?: React.ReactNode;
  scrollY?: boolean;
  scrollX?: boolean;
  scrollTop?: number;
  scrollIntoView?: string;
  scrollWithAnimation?: boolean;
  bounces?: boolean;
  onScroll?: (e: { detail: { scrollTop: number; scrollHeight: number } }) => void;
}

export const ScrollView: React.FC<ScrollViewProps> = ({
  children,
  scrollY,
  scrollX,
  scrollTop,
  scrollIntoView: _scrollIntoView,
  scrollWithAnimation,
  bounces: _bounces,
  onScroll,
  style,
  ...rest
}) => {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || scrollTop === undefined) return;
    if (scrollWithAnimation && typeof el.scrollTo === 'function') {
      el.scrollTo({ top: scrollTop, behavior: 'smooth' });
    } else {
      el.scrollTop = scrollTop;
    }
  }, [scrollTop, scrollWithAnimation]);

  const mergedStyle: React.CSSProperties = {
    overflowY: scrollY ? 'auto' : style?.overflowY,
    overflowX: scrollX ? 'auto' : style?.overflowX,
    ...style,
  };

  return (
    <div
      ref={ref}
      style={mergedStyle}
      onScroll={
        onScroll
          ? (e) => {
              const target = e.currentTarget;
              onScroll({
                detail: {
                  scrollTop: target.scrollTop,
                  scrollHeight: target.scrollHeight,
                },
              });
            }
          : undefined
      }
      {...rest}
    >
      {children}
    </div>
  );
};
