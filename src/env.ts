import { defineEnvVars } from '@sveltejs/kit/env'

export const variables = defineEnvVars({
  PUBLIC_WIKI_LOCALE: {
    public: true,
    schema: (value) => value?.trim() || 'en-US',
    description: 'BCP 47 locale for formatted dates'
  }
})
