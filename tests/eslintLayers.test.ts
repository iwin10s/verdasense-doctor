/**
 * The layer rules in eslint.config.mjs (architecture §2): a feature never
 * imports another feature; components, lib, data and styles never import
 * features or app. Linted as text at real paths so the file globs apply.
 */
import { ESLint } from 'eslint';

const eslint = new ESLint();
async function messages(filePath: string, code: string) {
  const [result] = await eslint.lintText(code, { filePath });
  return result!.messages.filter((m) => m.ruleId === 'no-restricted-imports').map((m) => m.message);
}

describe('import boundaries (architecture §2)', () => {
  it('a feature importing another feature fails', async () => {
    expect(
      await messages(
        'features/patient-detail/hooks/probe.ts',
        "import { patientKeys } from '@/features/patients/queries';\nexport const k = patientKeys;\n",
      ),
    ).toEqual([expect.stringMatching(/never imports another feature/)]);
  }, 30_000);
  it('a feature importing itself, lib or components passes', async () => {
    expect(
      await messages(
        'features/patient-detail/hooks/probe.ts',
        "import { detailKeys } from '@/features/patient-detail/queries';\nimport { patientKeys } from '@/lib/queryKeys';\nexport const k = [detailKeys, patientKeys];\n",
      ),
    ).toEqual([]);
  }, 30_000);
  it.each(['components/ui/probe.ts', 'lib/probe.ts', 'data/probe.ts'])(
    '%s importing a feature fails',
    async (path) => {
      expect(
        await messages(
          path,
          "import { detailKeys } from '@/features/patient-detail/queries';\nexport const k = detailKeys;\n",
        ),
      ).toEqual([expect.stringMatching(/never import features or app/)]);
    },
    30_000,
  );
});
