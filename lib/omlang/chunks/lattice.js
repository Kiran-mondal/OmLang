// One module, in its own file so the bundler makes it its own chunk.
// The page fetches this only when a program says `use "lattice"`.
export default () => import('./../lattice').then((m) => m.LATTICE);
