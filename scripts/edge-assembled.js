/**
 * Runtime page assembly (edge function route /assembled/*): the edge function puts the
 * nav and footer fragments into the page as <template data-edge-fragment="nav|footer">.
 * When one is there, the header / footer block uses it instead of fetching the fragment.
 * @param {string} name 'nav' or 'footer'
 * @returns {HTMLDivElement|null} a container with the fragment's sections, or null
 */
export default function takeAssembledFragment(name) {
  const template = document.querySelector(`template[data-edge-fragment="${name}"]`);
  if (!template) return null;
  const container = document.createElement('div');
  container.append(template.content.cloneNode(true));
  template.remove();
  return container;
}
