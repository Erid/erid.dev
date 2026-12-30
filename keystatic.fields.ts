import { fields } from '@keystatic/core'

// Field groups shared by the forms in keystatic.config.ts.

export const links = (label: string) =>
  fields.array(
    fields.object({
      label: fields.text({ label: 'Label', validation: { isRequired: true } }),
      url: fields.url({ label: 'URL', validation: { isRequired: true } }),
    }),
    { label, itemLabel: (props) => props.fields.label.value || 'Link' },
  )

export const textList = (label: string) =>
  fields.array(fields.text({ label: 'Item', validation: { isRequired: true } }), {
    label,
    itemLabel: (props) => props.value || 'Item',
  })

export const imageRefs = (label: string) =>
  fields.array(
    fields.object({
      src: fields.text({
        label: 'Path relative to src/assets',
        validation: { isRequired: true },
      }),
      alt: fields.text({ label: 'Alt text', validation: { isRequired: true } }),
    }),
    { label, itemLabel: (props) => props.fields.src.value || 'Image' },
  )

export const caseStudy = () =>
  fields.object(
    {
      published: fields.checkbox({
        label: 'Publish case study page',
        description: 'Leave off until the story is approved and complete.',
        defaultValue: false,
      }),
      challenge: fields.text({
        label: 'The challenge',
        description:
          'Separate paragraphs with a blank line. Wrap inline code in `backticks` and code blocks in ``` fences.',
        multiline: true,
      }),
      contribution: fields.text({
        label: 'My contribution',
        description:
          'Separate paragraphs with a blank line. Wrap inline code in `backticks` and code blocks in ``` fences.',
        multiline: true,
      }),
      decisions: fields.text({
        label: 'Decisions and trade-offs',
        description:
          'Separate paragraphs with a blank line. Wrap inline code in `backticks` and code blocks in ``` fences.',
        multiline: true,
      }),
      outcomes: fields.text({
        label: 'Verified outcomes and lessons',
        description:
          'Separate paragraphs with a blank line. Wrap inline code in `backticks` and code blocks in ``` fences.',
        multiline: true,
      }),
    },
    { label: 'Case study' },
  )

export const projectBrief = () =>
  fields.object(
    {
      challenge: fields.text({
        label: 'What was hard (up to 160 characters)',
        multiline: true,
        validation: { length: { max: 160 } },
      }),
      contribution: fields.text({
        label: 'What I did (up to 240 characters)',
        multiline: true,
        validation: { length: { max: 240 } },
      }),
      outcome: fields.text({
        label: 'What changed (up to 160 characters)',
        multiline: true,
        validation: { length: { max: 160 } },
      }),
      highlightOutcome: fields.checkbox({
        label: 'Set the outcome apart as a callout',
        description: 'Works best on one featured project at a time.',
        defaultValue: false,
      }),
    },
    {
      label: 'Brief (required for homepage projects)',
      description: 'Shown as flowing text without labels, so write full sentences.',
    },
  )

export const projectDiagram = () =>
  fields.object(
    {
      caption: fields.text({ label: 'Caption', validation: { length: { max: 60 } } }),
      lanes: fields.array(
        fields.object({
          label: fields.text({
            label: 'Lane name (when there are two)',
            validation: { length: { max: 24 } },
          }),
          stages: fields.array(
            fields.object({
              title: fields.text({
                label: 'Title',
                validation: { isRequired: true, length: { max: 32 } },
              }),
              note: fields.text({ label: 'Note', validation: { length: { max: 48 } } }),
              highlight: fields.checkbox({ label: 'Highlight this stage', defaultValue: false }),
            }),
            {
              label: 'Stages, in order (two to five)',
              itemLabel: (props) => props.fields.title.value || 'Stage',
            },
          ),
        }),
        {
          label: 'Lanes (one or two)',
          itemLabel: (props) => props.fields.label.value || 'Lane',
        },
      ),
    },
    { label: 'Architecture diagram (optional)' },
  )

const PRINT_DETAIL_LABELS = {
  '': 'Same as the shared résumé',
  full: 'Full: title, employer, dates, and bullets',
  brief: 'Brief: listed under Earlier experience',
  hidden: 'Hidden: left out of the PDF',
} as const

// Print detail only changes the PDF; the website always shows every role in full.
export const printDetail = <const T extends keyof typeof PRINT_DETAIL_LABELS>(
  values: readonly T[],
  defaultValue: T,
) =>
  fields.select({
    label: 'Detail in the PDF',
    options: values.map((value) => ({ label: PRINT_DETAIL_LABELS[value], value })),
    defaultValue,
  })
