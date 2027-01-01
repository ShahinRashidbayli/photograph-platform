import { fonts, getColors, radius, fontSize, type Theme } from '@/lib/design-tokens';

/**
 * Auth surface styles — derived from the app design tokens so the login /
 * register / magic-link screens share the dashboard's surfaces and its
 * light/dark theming instead of a stale hard-coded blue palette. The one
 * exception is the accent: the action and the links take the landing's orange
 * (see `accent` below), because these screens are the step out of the landing.
 *
 * `getAuthStyles(theme)` is the only entry point, deliberately. There used to
 * be a second one — a `getAuthStyles('light')` snapshot "for pages that don't
 * yet read the theme store" — and the two pages still on it (email
 * confirmation, customer magic-link verify) rendered a white card to every
 * dark-theme user who clicked a link in their inbox. A styles module that can
 * be imported without a theme will eventually be, so it no longer can be.
 */
export const getAuthStyles = (theme: Theme) => {
  const c = getColors(theme);
  const isDark = c.isDark;

  // The landing's accent pair (`--lp-accent` / `--lp-on-accent`, #340), so the
  // sign-in's one action and its links are the landing's orange and the step
  // from "Start free trial" to the form keeps one colour. Light uses the
  // darker shade because it is also link text there (5.9:1 on the page);
  // dark carries dark text on the fill, as the landing's buttons do.
  const accent = isDark ? '#E58457' : '#A8431A';
  const accentHover = isDark ? '#EC9A74' : '#923A16';
  const onAccent = isDark ? '#161513' : '#FFFFFF';

  return {
    accent,
    header: {
      marginBottom: '28px',
    },
    title: {
      // The UI face, like every page title and the landing headlines, so the
      // marketing site, sign-in and the app read as one product.
      fontFamily: fonts.sans,
      fontSize: '1.875rem',
      fontWeight: 600,
      color: c.text,
      margin: '0 0 8px 0',
      lineHeight: 1.15,
      letterSpacing: '-0.02em',
    },
    subtitle: {
      fontSize: '0.95rem',
      color: c.textMuted,
      margin: 0,
      lineHeight: 1.5,
    },

    // Form groups
    formGroup: {
      marginBottom: '20px',
    },
    label: {
      display: 'block',
      fontSize: '0.85rem',
      fontWeight: 600,
      color: c.text,
      marginBottom: '8px',
      letterSpacing: '0.01em',
    },
    input: {
      width: '100%',
      padding: '12px 14px',
      fontSize: '0.95rem',
      border: `1px solid ${c.border}`,
      borderRadius: radius.control,
      color: c.text,
      background: c.surfaceAlt,
      boxSizing: 'border-box' as const,
      fontFamily: 'inherit',
      transition: 'border-color 0.2s, box-shadow 0.2s',
    },
    // Use the `border` shorthand (not `borderColor`) so it doesn't clash with
    // the shorthand `border` set on `input` — mixing the two makes React warn
    // and can drop the property on the focus/blur re-render.
    inputFocus: {
      border: `1px solid ${c.primary}`,
      outline: 'none',
      boxShadow: `0 0 0 3px ${isDark ? 'rgba(245, 245, 244, 0.16)' : 'rgba(28, 25, 23, 0.12)'}`,
    },
    helperText: {
      fontSize: fontSize.sm,
      color: c.textSubtle,
      marginTop: '4px',
    },

    // Buttons
    button: {
      width: '100%',
      padding: '12px 18px',
      fontSize: '0.9rem',
      fontWeight: 600,
      border: 'none',
      borderRadius: radius.control,
      cursor: 'pointer',
      transition: 'all 0.2s',
    },
    buttonPrimary: {
      background: accent,
      color: onAccent,
      boxShadow: 'none',
    },
    buttonPrimaryHover: {
      background: accentHover,
      transform: 'translateY(-1px)',
      boxShadow: 'none',
    },
    buttonSecondary: {
      background: 'transparent',
      border: `1px solid ${c.border}`,
      color: c.text,
    },
    buttonDisabled: {
      opacity: 0.5,
      cursor: 'not-allowed',
    },

    alertInfo: {
      background: c.infoBg,
      color: c.infoText,
      border: `1px solid ${c.infoBorder}`,
      padding: '12px 14px',
      borderRadius: radius.control,
      fontSize: fontSize.base,
      marginBottom: '16px',
    },
    alertError: {
      background: c.dangerBg,
      color: c.dangerText,
      border: `1px solid ${c.dangerBorder}`,
      padding: '14px 16px',
      borderRadius: radius.control,
      fontSize: '0.9rem',
      marginBottom: '20px',
      display: 'flex',
      alignItems: 'center',
      gap: '10px',
    },

    // Links & Footer text
    link: {
      color: accent,
      textDecoration: 'none',
      fontWeight: 600,
      cursor: 'pointer',
      transition: 'color 0.2s',
    },
    centerText: {
      textAlign: 'center' as const,
      fontSize: '0.9rem',
      color: c.textMuted,
      marginTop: '20px',
      lineHeight: 1.5,
    },
    divider: {
      textAlign: 'center' as const,
      fontSize: '0.85rem',
      color: c.textSubtle,
      margin: '24px 0',
      position: 'relative' as const,
    },
    dividerLine: {
      borderTop: `1px solid ${c.border}`,
      marginTop: '8px',
      marginBottom: '8px',
    },
  };
};
