---
name: HejHola
description: Existing white learning-app shell with teal controls and painted stories.
colors:
  paper: "#fff"
  ink: "#233e46"
  muted: "#62777d"
  line: "#e5ebeb"
  accent: "#117655"
  primary: "#138568"
  primary-hover: "#159671"
  journey-surface: "#e6f1eb"
  journey-title: "#173d32"
  journey-copy: "#294f44"
  journey-muted: "#465f66"
  active-surface: "#eaf7ed"
  active-border: "#bce0c1"
typography:
  interface:
    fontFamily: "Nunito, ui-rounded, system-ui, sans-serif"
  headline:
    fontFamily: "Nunito, ui-rounded, system-ui, sans-serif"
    fontSize: "32px"
    fontWeight: 900
    lineHeight: 1.25
    letterSpacing: "-0.7px"
  story-title:
    fontFamily: "Georgia, serif"
    fontSize: "clamp(2.1rem, 6vw, 3.35rem)"
    fontWeight: 700
    lineHeight: 1.13
  journey-title:
    fontFamily: "Georgia, serif"
    fontSize: "clamp(2rem, 3.5vw, 3.1rem)"
    fontWeight: 700
    lineHeight: 1.08
  reading:
    fontFamily: "Georgia, serif"
    fontSize: "1.4rem"
    fontWeight: 400
    lineHeight: 1.65
  button:
    fontFamily: "Nunito, ui-rounded, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 850
    letterSpacing: "0.15px"
rounded:
  journey: "12px"
  button: "14px"
  navigation: "15px"
  panel: "18px"
spacing:
  button: "12px 22px"
  panel: "25px"
  journey-invitation: "clamp(1.4rem, 3vw, 2.6rem)"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.paper}"
    typography: "{typography.button}"
    rounded: "{rounded.button}"
    padding: "{spacing.button}"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
  button-secondary:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.button}"
    rounded: "{rounded.button}"
    padding: "{spacing.button}"
  button-light:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.accent}"
    typography: "{typography.button}"
    rounded: "{rounded.button}"
    padding: "{spacing.button}"
  journey-surface:
    backgroundColor: "{colors.journey-surface}"
    rounded: "{rounded.journey}"
  panel:
    backgroundColor: "{colors.paper}"
    rounded: "{rounded.panel}"
    padding: "{spacing.panel}"
---

# Design System: HejHola

## Overview

HejHola combines a white learning-app shell, teal-green controls and warm painted story illustrations. Rounded Nunito navigation and controls sit alongside Georgia story titles and reading text. This documents the existing system and its approved story-journey extension; it does not establish a new identity.

Extracted from `src/studio.css`, `src/pages/stories.css`, `src/components/story-journey.css`, and their Home, StoryJourney, Stories and Speaking components. Product constraints are in `PRODUCT.md`; the surface direction and behaviour remain in `docs/story-journey.md`. Token names here describe observed roles; they do not introduce new CSS variables. No new named creative metaphor was requested.

## Colors

Teal-green marks actions and selected states; white, pale green and subtle grey-green borders separate surfaces. The primary button differs from the darker accent used for links. Journey headings and copy use their own dark green tones. Existing coloured navigation icons and practice-status accents remain local to those components; this is not a replacement palette for them.

## Typography

Nunito is locally loaded with weights 400–900. Use its rounded interface voice for controls and utility headings. Georgia provides the story voice, including reader paragraphs, story-library titles, journey invitations and speaking-scenario titles. The Today invitation title becomes 2rem on narrow screens; this is a component-specific adjustment, not a global heading reset.

## Layout

The desktop shell has a fixed left rail (218px), content padding (34px 42px 50px), and content capped at 1080px. At 1180px the rail becomes 195px. At 1000px the shell changes to a sticky top header and fixed bottom navigation with safe-area padding. At 760px main content padding becomes 24px 20px 105px; at 360px horizontal padding becomes 15px.

The reader is capped at 43rem; the conversation page at 46rem. The story library uses three columns, dropping to two at 560px. The Today scene uses a 1.2fr / 1fr split, with the existing artwork beside the invitation. At 700px it stacks art above copy, uses a 1.9 image aspect ratio and 1.25rem invitation padding. Read / Join in / Keep a phrase remain three short columns. These layouts belong to their surfaces, rather than every screen.

## Elevation & Depth

Most structure comes from borders and pale surfaces. Buttons have a solid downward base (4px at rest, 1px when pressed), with a 3px downward press movement. Collection cards also use a small solid base; story covers use a soft shadow. The journey invitation and handoff use flat tinted surfaces. Exact shadow and motion values are recorded in the sidecar. Existing reduced-motion handling shortens transitions and animations and disables smooth scrolling.

## Shapes

Buttons, navigation, panels and journey surfaces retain distinct rounded corners from the tokens above. Book covers have tighter left corners than right corners; keepsake thumbnails preserve this book shape. Story images crop with `object-fit: cover`; retain the existing source files and character artwork.

## Components

- **Buttons:** Primary teal, white secondary with a visible border, and white light variant with accent text. Minimum height is 48px. Hover changes the fill; press depresses the base. Disabled controls use half opacity and the default cursor.
- **Navigation and filters:** Rounded, bold sans-serif labels. Selected navigation and filters combine a pale green fill with a green border. Navigation becomes icon-over-label on the bottom bar.
- **Fields:** Preserve labelled native controls. The journey reading-level select has a 44px minimum height and compact rounded border. The recap meaning field is full width with a simple border. App inputs, selects and textareas become 16px at 760px to keep phone entry readable.
- **Panels:** White settings/conversation panels use a 2px line-colour border and the panel radius. Standard padding reduces to 21px at 760px.
- **Reading:** Individual words are text-like buttons, with green hover/expanded highlighting. Sentence translations expand into a pale lookup surface. Keep translation and save actions adjacent to the relevant text.
- **Story continuity:** Today, the completed-reader handoff and the ready-to-speak screen reuse the story's last illustration. The completed-conversation keepsake uses its existing cover. Voice starts only from the explicit conversation action; its ready, calling and finished states remain visibly distinct.
- **Focus:** The shell uses a 3px blue outline with 4px offset; journey/handoff controls use a 3px green outline with 4px offset. Reader controls use a 2px accent outline with 2px offset. Preserve these scoped treatments rather than removing outlines.

## Do's and Don'ts

- Do reuse existing story artwork verbatim and preserve character consistency.
- Do use serif type for story content and the existing sans-serif for navigation and controls.
- Do retain visible focus, labelled controls and stable content while loading.

- Don't generate replacement artwork or introduce a new visual identity for this extension.
- Don't add decorative animation to the story journey.
- Don't turn the Today composition into a mandatory layout for every app screen.
