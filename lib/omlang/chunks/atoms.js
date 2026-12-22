// One module, in its own file so the bundler makes it its own chunk.
// The page fetches this only when a program says `use "atoms"`.
export default () => import('./../atoms').then((m) => m.ATOMS_MODULE);
