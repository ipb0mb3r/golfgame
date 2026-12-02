// The course kit's intro card (L3): the text every hole of a course shares (subtitle + the hole's own lines).
// courseIntro('Buttercup Meadows') → ({ par, tagline, steps, blurb, next?, prev? }) → the hole's intro.
// next = the next hole's id (a link on the intro and result cards when the hole is played alone)
export const courseIntro = label => ({ par, tagline, steps, blurb, next = null, prev = null }) => ({
  subtitle: `Par ${par} · {yards} yards · <i>${label}</i>`,
  tagline, steps, blurb,
  ...(prev ? { link: { hole: prev, text: '← Previous hole' } } : {}),
  ...(next ? { resultLink: { hole: next, text: 'Next hole →' } } : {}),
});
