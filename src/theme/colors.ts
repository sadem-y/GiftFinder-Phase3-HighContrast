// src/theme/colors.ts
// Single source of truth for the Gift Finder palette (from the PDF design).

export const COLORS = {
  primary: '#7656A5', // purple buttons, borders, focus rings
  accent: '#FFDE66', // yellow "Create Account" button, "See all" pill
  pink: '#FF6881', // category cards, hearts, gift graphic
  lavenderBg: '#F8F3FC', // soft purple surfaces
  pinkBg: '#FFF0F3', // app background
  ink: '#4B2365', // headings and main text
  success: '#65BFA6', // confirmations (e.g. email corrected)
  errorText: '#B4233A', // error message text (passes 4.5:1 on white and #FFF0F3)
  errorBorder: '#E53950', // error input borders and icons
  white: '#FFFFFF',
  mutedText: '#6B5A7B', // secondary text
  inputBorder: '#7656A5',
  disabled: '#B9A9CF',
} as const;

export const FONT_FAMILY =
  "'Poppins', 'Segoe UI', system-ui, -apple-system, 'Helvetica Neue', Arial, sans-serif";

// Minimum touch target (WCAG 2.5.5 / Apple HIG)
export const MIN_TOUCH = 44;
