// One module, in its own file so the bundler makes it its own chunk.
// The page fetches this only when a program says `use "scene"`.
export default () => import('./../stage').then((m) => m.SCENE);
