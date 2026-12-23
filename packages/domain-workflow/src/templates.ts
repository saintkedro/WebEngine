import type { StageDefinition, TransitionDefinition, WorkflowDefinition } from './definition.ts';

// The two workflow templates in use at Phase 3 (docs/10-production-workflow.md).
// Changing anything here creates a new template version on the next sync. Projects
// already running keep the version they started with.
//
// Staff roles are capabilities, never named people. SLA targets stay empty until the
// pilot measures real timings.

const handover = (prefix: string): StageDefinition['tasks'] => [
  { key: `${prefix}deliverables_handed_over`, title: 'Hand over all deliverables to the client' },
  { key: `${prefix}export_available`, title: 'Confirm the client can export their website bundle' },
  { key: `${prefix}domain_status`, title: 'Record the domain status (live, pending or client-managed)' },
  { key: `${prefix}client_sign_off`, title: 'Record the client sign-off' },
];

const launchStages: StageDefinition[] = [
  {
    key: 'lead', name: 'Lead', clientLabel: 'Request received', spine: 'lead', initial: true,
    tasks: [{ key: 'confirm_contact', title: 'Confirm the business and contact details' }],
  },
  {
    key: 'quoted', name: 'Quote issued', clientLabel: 'Quote sent', spine: 'quoted',
    tasks: [{ key: 'issue_quote', title: 'Issue the quote to the client' }],
  },
  { key: 'payment_pending', name: 'Awaiting payment', clientLabel: 'Awaiting payment', spine: 'accepted' },
  { key: 'payment_verified', name: 'Payment verified', clientLabel: 'Payment received', spine: 'funded', mode: 'automated' },
  { key: 'provisioned', name: 'Provisioned', clientLabel: 'Your account is ready', spine: 'discovery', mode: 'automated' },
  { key: 'onboarding_in_progress', name: 'Onboarding', clientLabel: 'Tell us about your business', spine: 'discovery' },
  { key: 'content_submitted', name: 'Content submitted', clientLabel: 'Content received', spine: 'discovery', mode: 'automated' },
  { key: 'theme_selected', name: 'Theme selected', clientLabel: 'Design chosen', spine: 'in_production', mode: 'automated' },
  { key: 'generation_queued', name: 'Generation queued', clientLabel: 'Building your website', spine: 'in_production', mode: 'automated' },
  { key: 'generated', name: 'Generated', clientLabel: 'Building your website', spine: 'in_production', mode: 'automated' },
  { key: 'auto_qa', name: 'Automated checks', clientLabel: 'Checking your website', spine: 'internal_review', mode: 'automated' },
  {
    key: 'human_review', name: 'Human review', clientLabel: 'Checking your website', spine: 'internal_review',
    tasks: [
      { key: 'review_site', title: 'Review the preview, the quality report and any generated text' },
      // Until a malware scanner is chosen (D-37), every image is approved by staff.
      { key: 'approve_images', title: 'Approve the uploaded images' },
    ],
  },
  { key: 'changes_requested', name: 'Changes requested', clientLabel: 'Updating your website', spine: 'in_production' },
  { key: 'awaiting_customer_approval', name: 'Awaiting client approval', clientLabel: 'Ready for your approval', spine: 'client_approval' },
  { key: 'awaiting_domain', name: 'Awaiting domain', clientLabel: 'Setting up your web address', spine: 'handover' },
  { key: 'domain_verified', name: 'Domain verified', clientLabel: 'Setting up your web address', spine: 'handover', mode: 'automated' },
  { key: 'published', name: 'Published', clientLabel: 'Your website is live', spine: 'handover', tasks: handover('') },
  { key: 'handover_complete', name: 'Handover complete', clientLabel: 'Handed over', spine: 'delivered' },
  { key: 'care', name: 'Care', clientLabel: 'Hosting and care', spine: 'care' },
  { key: 'closed', name: 'Closed', clientLabel: 'Closed', spine: 'closed', terminal: true },
  { key: 'cancelled', name: 'Cancelled', clientLabel: 'Cancelled', spine: 'closed', terminal: true },
];

const launchTransitions: TransitionDefinition[] = [
  { from: 'lead', to: 'quoted', guards: ['stage_tasks_done'] },
  { from: 'lead', to: 'cancelled', requiresReason: true },
  { from: 'quoted', to: 'payment_pending', guards: ['stage_tasks_done'] },
  { from: 'quoted', to: 'cancelled', requiresReason: true },
  { from: 'payment_pending', to: 'payment_verified', automated: true },
  { from: 'payment_pending', to: 'cancelled', automated: true, requiresReason: true },
  { from: 'payment_verified', to: 'provisioned', automated: true },
  { from: 'provisioned', to: 'onboarding_in_progress', automated: true },
  { from: 'onboarding_in_progress', to: 'content_submitted', automated: true },
  { from: 'content_submitted', to: 'theme_selected', automated: true },
  { from: 'theme_selected', to: 'generation_queued', automated: true },
  { from: 'generation_queued', to: 'generated', automated: true },
  { from: 'generated', to: 'auto_qa', automated: true },
  { from: 'auto_qa', to: 'human_review', automated: true },
  { from: 'auto_qa', to: 'awaiting_customer_approval', automated: true },
  { from: 'human_review', to: 'changes_requested', requiresReason: true },
  { from: 'human_review', to: 'awaiting_customer_approval', guards: ['stage_tasks_done'] },
  { from: 'changes_requested', to: 'content_submitted', automated: true },
  { from: 'awaiting_customer_approval', to: 'changes_requested', automated: true },
  { from: 'awaiting_customer_approval', to: 'awaiting_domain', automated: true, guards: ['approved'] },
  { from: 'awaiting_domain', to: 'domain_verified', automated: true },
  { from: 'domain_verified', to: 'published', automated: true },
  { from: 'published', to: 'handover_complete', guards: ['stage_tasks_done'] },
  { from: 'handover_complete', to: 'care' },
  { from: 'care', to: 'closed', requiresReason: true },
];

export const LAUNCH_PACKAGE_TEMPLATE: WorkflowDefinition = {
  key: 'launch_package',
  name: 'Business Launch Package',
  description: 'From lead and quote through verified payment, onboarding, generation, review, approval, domain and handover.',
  stages: launchStages,
  transitions: launchTransitions,
};

const customStages: StageDefinition[] = [
  { key: 'lead', name: 'Lead', clientLabel: 'Request received', spine: 'lead', initial: true },
  {
    key: 'discovery', name: 'Discovery', clientLabel: 'Discovery', spine: 'qualified',
    tasks: [{ key: 'discovery_call', title: 'Hold the discovery call and record what the client needs' }],
  },
  {
    key: 'proposal', name: 'Proposal', clientLabel: 'Proposal sent', spine: 'quoted',
    tasks: [
      // The checklist itself is open decision D-51; the task makes sure the decision is recorded.
      { key: 'record_engine_or_code', title: 'Record the engine-or-code decision against the written checklist' },
      { key: 'send_proposal', title: 'Send the proposal with its custom lines and payment schedule' },
    ],
  },
  { key: 'accepted', name: 'Accepted', clientLabel: 'Proposal accepted', spine: 'accepted' },
  { key: 'deposit_paid', name: 'Deposit verified', clientLabel: 'Deposit received', spine: 'funded', mode: 'automated' },
  { key: 'design', name: 'Design', clientLabel: 'Design', spine: 'in_production' },
  { key: 'design_approval', name: 'Design approval', clientLabel: 'Ready for your approval', spine: 'client_approval' },
  { key: 'build', name: 'Build', clientLabel: 'Build', spine: 'in_production' },
  {
    key: 'internal_review', name: 'Internal review', clientLabel: 'Checking your website', spine: 'internal_review',
    tasks: [{ key: 'internal_checks', title: 'Run the internal checks: content, links, mobile, accessibility, performance' }],
  },
  { key: 'client_review', name: 'Client review', clientLabel: 'Ready for your approval', spine: 'client_approval' },
  { key: 'launch', name: 'Launch', clientLabel: 'Launch', spine: 'handover', tasks: handover('') },
  { key: 'delivered', name: 'Delivered', clientLabel: 'Delivered', spine: 'delivered' },
  { key: 'care', name: 'Care', clientLabel: 'Hosting and care', spine: 'care' },
  { key: 'closed', name: 'Closed', clientLabel: 'Closed', spine: 'closed', terminal: true },
  { key: 'cancelled', name: 'Cancelled', clientLabel: 'Cancelled', spine: 'closed', terminal: true },
];

const customTransitions: TransitionDefinition[] = [
  { from: 'lead', to: 'discovery' },
  { from: 'lead', to: 'cancelled', requiresReason: true },
  { from: 'discovery', to: 'proposal', guards: ['stage_tasks_done'] },
  { from: 'discovery', to: 'cancelled', requiresReason: true },
  { from: 'proposal', to: 'accepted', guards: ['stage_tasks_done'] },
  { from: 'proposal', to: 'cancelled', requiresReason: true },
  { from: 'accepted', to: 'deposit_paid', automated: true },
  { from: 'accepted', to: 'cancelled', requiresReason: true },
  { from: 'deposit_paid', to: 'design' },
  { from: 'design', to: 'design_approval' },
  { from: 'design_approval', to: 'design', requiresReason: true },
  { from: 'design_approval', to: 'build', guards: ['approved'] },
  { from: 'build', to: 'internal_review' },
  { from: 'internal_review', to: 'build', requiresReason: true },
  { from: 'internal_review', to: 'client_review', guards: ['stage_tasks_done'] },
  { from: 'client_review', to: 'build', requiresReason: true },
  { from: 'client_review', to: 'launch', guards: ['approved'] },
  { from: 'launch', to: 'delivered', guards: ['stage_tasks_done'] },
  { from: 'delivered', to: 'care' },
  { from: 'care', to: 'closed', requiresReason: true },
];

export const CUSTOM_WEBSITE_TEMPLATE: WorkflowDefinition = {
  key: 'custom_website',
  name: 'Custom website',
  description: 'Discovery, proposal with a payment schedule, design, build, review, launch and handover. Engine by default.',
  stages: customStages,
  transitions: customTransitions,
};

export const WORKFLOW_TEMPLATES: readonly WorkflowDefinition[] = [
  LAUNCH_PACKAGE_TEMPLATE,
  CUSTOM_WEBSITE_TEMPLATE,
];
