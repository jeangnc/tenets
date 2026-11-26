const test = /\.(?:test|spec)\./;
const testkit = /\.testkit\./;

export function isTest(basename: string): boolean {
  return test.test(basename);
}

export function isTestSupport(basename: string): boolean {
  return isTest(basename) || testkit.test(basename);
}
