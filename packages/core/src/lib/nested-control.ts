/** container の中に置いたリンクやボタンなどを押したか */
export function isNestedControl(event: Event, container: Element) {
  if (!(event.target instanceof Element)) return false;
  const control = event.target.closest("a[href], button, input, select, textarea, label");
  return control !== null && control !== container && container.contains(control);
}
