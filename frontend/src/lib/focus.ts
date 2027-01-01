/** For when the button that had the focus goes away. A heading takes focus only when asked to. */
export function focusHeading(id: string) {
  const heading = document.getElementById(id);
  if (heading) heading.tabIndex = -1;
  heading?.focus();
}
