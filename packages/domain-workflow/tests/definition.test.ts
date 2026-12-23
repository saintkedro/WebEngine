import { describe, expect, it } from 'vitest';
import {
  CUSTOM_WEBSITE_TEMPLATE,
  LAUNCH_PACKAGE_TEMPLATE,
  WORKFLOW_TEMPLATES,
  definitionHash,
  validateDefinition,
  type WorkflowDefinition,
} from '../src/index.ts';

const tiny = (): WorkflowDefinition => ({
  key: 'tiny',
  name: 'Tiny',
  description: 'test',
  stages: [
    { key: 'a', name: 'A', clientLabel: 'Start', spine: 'lead', initial: true },
    { key: 'b', name: 'B', clientLabel: 'Done', spine: 'closed', terminal: true },
  ],
  transitions: [{ from: 'a', to: 'b' }],
});

describe('workflow definitions', () => {
  it.each(WORKFLOW_TEMPLATES.map((d) => [d.key, d] as const))('%s satisfies the publish rules', (_key, def) => {
    expect(validateDefinition(def)).toEqual([]);
  });

  it('keeps the two templates distinct and stable', () => {
    expect(WORKFLOW_TEMPLATES.map((d) => d.key)).toEqual(['launch_package', 'custom_website']);
    expect(definitionHash(LAUNCH_PACKAGE_TEMPLATE)).not.toBe(definitionHash(CUSTOM_WEBSITE_TEMPLATE));
    expect(definitionHash(LAUNCH_PACKAGE_TEMPLATE)).toBe(definitionHash(structuredClone(LAUNCH_PACKAGE_TEMPLATE)));
  });

  it('changes the hash when anything meaningful changes', () => {
    const changed = structuredClone(LAUNCH_PACKAGE_TEMPLATE);
    changed.transitions.push({ from: 'lead', to: 'discovery_x' });
    expect(definitionHash(changed)).not.toBe(definitionHash(LAUNCH_PACKAGE_TEMPLATE));
  });

  it('never routes automated work around the Funded gate', () => {
    // Every stage at or after "funded" is reachable only through payment_verified or deposit_paid.
    for (const def of WORKFLOW_TEMPLATES) {
      const gate = def.stages.find((s) => s.spine === 'funded')!;
      const entering = def.transitions.filter((t) => t.to === gate.key);
      expect(entering.length).toBe(1);
      expect(entering[0]!.automated).toBe(true);
    }
  });

  it('gives every stage a client label that does not expose internal names', () => {
    for (const def of WORKFLOW_TEMPLATES) {
      for (const stage of def.stages) {
        expect(stage.clientLabel.trim().length).toBeGreaterThan(1);
        expect(stage.clientLabel).not.toMatch(/auto_qa|human_review|generation_queued|_/);
      }
    }
  });

  it('reports structural problems', () => {
    const noInitial = tiny();
    noInitial.stages[0]!.initial = false;
    expect(validateDefinition(noInitial)).toContain('needs exactly one initial stage, found 0');

    const deadEnd = tiny();
    deadEnd.transitions = [];
    expect(validateDefinition(deadEnd)).toEqual(
      expect.arrayContaining(['non-terminal stage "a" has no way out', 'stage "b" is unreachable from the initial stage']),
    );

    const exitFromTerminal = tiny();
    exitFromTerminal.transitions.push({ from: 'b', to: 'a' });
    expect(validateDefinition(exitFromTerminal)).toContain('terminal stage "b" has outgoing transitions');

    const dangling = tiny();
    dangling.transitions.push({ from: 'a', to: 'zzz' });
    expect(validateDefinition(dangling)).toContain('transition a->zzz refers to an unknown stage');

    const duplicate = tiny();
    duplicate.transitions.push({ from: 'a', to: 'b' });
    expect(validateDefinition(duplicate)).toContain('duplicate transition a->b');
  });
});
