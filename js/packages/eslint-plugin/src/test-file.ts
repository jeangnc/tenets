const test = /\.(?:test|spec)\.[cm]?[jt]sx?$/;
const testkit = /\.testkit\.[cm]?[jt]sx?$/;

export function isTest(basename: string): boolean {
  return test.test(basename);
}

export function isTestSupport(basename: string): boolean {
  return isTest(basename) || testkit.test(basename);
}
