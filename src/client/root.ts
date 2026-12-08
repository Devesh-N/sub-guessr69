/** The element each entrypoint mounts React into. */
export const getRootElement = (): HTMLElement => {
  const root = document.getElementById('root');
  if (root === null) {
    throw new Error('Missing #root element');
  }
  return root;
};
