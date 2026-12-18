import fs from 'fs';
import path from 'path';
import { runOmLang } from '../Engine';

// expected_output.json is produced by the Python compiler + VM
// (compiler/tests/generate_expected.py). Both engines must print the same text.
const programs = JSON.parse(fs.readFileSync(path.join(__dirname, 'programs.json'), 'utf8'));
const expected = JSON.parse(
  fs.readFileSync(path.join(__dirname, '../../../compiler/tests/expected_output.json'), 'utf8'),
);

describe('the JS engine and the Python VM agree', () => {
  for (const [name, code] of Object.entries(programs)) {
    test(name, () => {
      const result = runOmLang(code);
      const want = expected[name];
      if (want.ok) {
        expect(result.success).toBe(true);
        expect(result.result).toBe(want.output);
      } else {
        expect(result.success).toBe(false);
      }
    });
  }
});
