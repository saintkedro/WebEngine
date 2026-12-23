// The fixed field sets of the enquiry forms (docs/04 `enquiries`, docs/07 section 3).
// The renderer draws these fields and, from Phase 3, the intake endpoint validates
// submissions against the same specification, so the two can never disagree.

export const ENQUIRY_TYPES = [
  'contact',
  'product',
  'admission',
  'reservation',
  'property',
  'consultation',
  'room_booking',
] as const;
export type EnquiryType = (typeof ENQUIRY_TYPES)[number];

export type FieldInput = 'text' | 'email' | 'tel' | 'date' | 'time' | 'number' | 'textarea';

export interface EnquiryField {
  name: string;
  label: string;
  input: FieldInput;
  required: boolean;
  autocomplete?: string;
  maxLength: number;
}

const name = (label = 'Your name'): EnquiryField => ({
  name: 'visitor_name',
  label,
  input: 'text',
  required: true,
  autocomplete: 'name',
  maxLength: 120,
});
const phone = (required = true): EnquiryField => ({
  name: 'visitor_phone',
  label: 'Phone number',
  input: 'tel',
  required,
  autocomplete: 'tel',
  maxLength: 30,
});
const email = (required = false): EnquiryField => ({
  name: 'visitor_email',
  label: 'Email address',
  input: 'email',
  required,
  autocomplete: 'email',
  maxLength: 254,
});
const message = (label = 'Message', required = false): EnquiryField => ({
  name: 'message',
  label,
  input: 'textarea',
  required,
  maxLength: 2000,
});
const custom = (
  n: string,
  label: string,
  input: FieldInput,
  required: boolean,
  maxLength = 120,
): EnquiryField => ({
  name: n,
  label,
  input,
  required,
  maxLength,
});

export const ENQUIRY_FORMS: Record<EnquiryType, readonly EnquiryField[]> = {
  contact: [name(), phone(false), email(true), message('How can we help?', true)],
  product: [
    name(),
    phone(),
    email(),
    custom('item', 'Item you are interested in', 'text', false),
    message(),
  ],
  admission: [
    name('Parent or guardian name'),
    phone(),
    email(),
    custom('child_name', 'Child’s name', 'text', true),
    custom('class_or_programme', 'Class or programme', 'text', false),
    message(),
  ],
  reservation: [
    name(),
    phone(),
    custom('date', 'Date', 'date', true, 10),
    custom('time', 'Time', 'time', true, 5),
    custom('guests', 'Number of guests', 'number', true, 3),
    message('Special requests'),
  ],
  property: [
    name(),
    phone(),
    email(),
    custom('property', 'Property you are asking about', 'text', false),
    message(),
  ],
  consultation: [
    name(),
    phone(),
    email(),
    custom('topic', 'What do you need help with?', 'text', true, 200),
    custom('preferred_date', 'Preferred date', 'date', false, 10),
    message(),
  ],
  room_booking: [
    name(),
    phone(),
    email(),
    custom('check_in', 'Check-in date', 'date', true, 10),
    custom('check_out', 'Check-out date', 'date', true, 10),
    custom('guests', 'Number of guests', 'number', true, 3),
    message('Special requests'),
  ],
};
