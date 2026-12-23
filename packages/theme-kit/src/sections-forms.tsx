import type { ReactNode } from 'react';
import { ENQUIRY_FORMS, hasText, type EnquiryField, type EnquiryType } from '@eds/content-model';
import { SectionFrame } from './primitives.tsx';
import type { RenderContext, SectionProps } from './types.ts';

// Enquiry forms (docs/04 `enquiries`). The fields come from ENQUIRY_FORMS, which the
// Phase 3 intake endpoint validates against, so the form and the server agree.
// Without an `enquiryAction` (previews) the form is shown switched off and says so:
// a preview never pretends to collect real enquiries.

interface FormContent {
  heading?: string | undefined;
  intro?: string | undefined;
  submitLabel: string;
  consentText?: string | undefined;
}

function Field({ field, formId }: { field: EnquiryField; formId: string }): ReactNode {
  const inputId = `${formId}-${field.name}`;
  const wide = field.input === 'textarea';
  const common = {
    id: inputId,
    name: field.name,
    required: field.required,
    maxLength: field.maxLength,
    ...(field.autocomplete ? { autoComplete: field.autocomplete } : {}),
  };
  return (
    <div className={`eds-field${wide ? ' eds-field--wide' : ''}`}>
      <label htmlFor={inputId}>
        {field.label}
        {field.required ? <span className="eds-required"> (required)</span> : null}
      </label>
      {field.input === 'textarea' ? (
        <textarea {...common} rows={4} />
      ) : field.input === 'number' ? (
        <input {...common} type="number" min={1} max={999} inputMode="numeric" />
      ) : (
        <input {...common} type={field.input} />
      )}
    </div>
  );
}

export function EnquiryForm({
  id,
  type,
  variant,
  enquiryType,
  content,
  ctx,
}: {
  id: string;
  type: SectionProps['type'];
  variant: string;
  enquiryType: EnquiryType;
  content: FormContent;
  ctx: RenderContext;
}): ReactNode {
  const action = ctx.enquiryAction;
  const formId = `f-${id}`;
  const isTarget = ctx.firstFormSectionId === id;
  const fields = ENQUIRY_FORMS[enquiryType];
  return (
    <SectionFrame
      id={id}
      type={type}
      variant={variant}
      heading={content.heading}
      intro={content.intro}
    >
      <div id={isTarget ? 'enquiry' : undefined} className="eds-form-wrap">
        <form className="eds-form" method="post" {...(action ? { action } : {})}>
          <fieldset disabled={!action}>
            <legend className="eds-sr-only">{content.heading ?? 'Enquiry form'}</legend>
            {action ? (
              <>
                <input type="hidden" name="enquiry_type" value={enquiryType} />
                <input type="hidden" name="section_id" value={id} />
              </>
            ) : null}
            <div className="eds-form__grid">
              {fields.map((field) => (
                <Field key={field.name} field={field} formId={formId} />
              ))}
            </div>
            {hasText(content.consentText) ? (
              <p className="eds-consent">{content.consentText}</p>
            ) : null}
            <button type="submit" className="eds-btn eds-btn--primary eds-form__submit">
              {content.submitLabel}
            </button>
          </fieldset>
          {!action ? (
            <p className="eds-form-note" role="note">
              Preview only. This form starts collecting enquiries when your website is published.
            </p>
          ) : null}
        </form>
      </div>
    </SectionFrame>
  );
}

export const ContactForm = ({ id, type, variant, content, ctx }: SectionProps<'contact_form'>) => (
  <EnquiryForm
    id={id}
    type={type}
    variant={variant}
    content={content}
    ctx={ctx}
    enquiryType={content.purpose}
  />
);
export const ReservationForm = ({
  id,
  type,
  variant,
  content,
  ctx,
}: SectionProps<'reservation_form'>) => (
  <EnquiryForm
    id={id}
    type={type}
    variant={variant}
    content={content}
    ctx={ctx}
    enquiryType="reservation"
  />
);
export const PropertyEnquiryForm = ({
  id,
  type,
  variant,
  content,
  ctx,
}: SectionProps<'property_enquiry_form'>) => (
  <EnquiryForm
    id={id}
    type={type}
    variant={variant}
    content={content}
    ctx={ctx}
    enquiryType="property"
  />
);
export const ConsultationForm = ({
  id,
  type,
  variant,
  content,
  ctx,
}: SectionProps<'consultation_form'>) => (
  <EnquiryForm
    id={id}
    type={type}
    variant={variant}
    content={content}
    ctx={ctx}
    enquiryType="consultation"
  />
);
export const BookingEnquiryForm = ({
  id,
  type,
  variant,
  content,
  ctx,
}: SectionProps<'booking_enquiry_form'>) => (
  <EnquiryForm
    id={id}
    type={type}
    variant={variant}
    content={content}
    ctx={ctx}
    enquiryType="room_booking"
  />
);
export const LandingForm = ({ id, type, variant, content, ctx }: SectionProps<'landing_form'>) => (
  <EnquiryForm
    id={id}
    type={type}
    variant={variant}
    content={content}
    ctx={ctx}
    enquiryType="contact"
  />
);
