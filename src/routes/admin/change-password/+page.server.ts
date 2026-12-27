import { redirect } from '@sveltejs/kit'
import { executeChangePassword, failChangePassword } from '$lib/server/change-password-action.js'
import type { PageServerLoad, Actions } from './$types'

export const load: PageServerLoad = ({ locals }) => {
  if (!locals.user) redirect(303, '/login')
  return { mustChange: locals.user.mustChangePw, isAdmin: locals.user.isAdmin }
}

export const actions: Actions = {
  default: async ({ request, locals, cookies, getClientAddress }) => {
    const result = await executeChangePassword({ request, locals, cookies, getClientAddress })
    if (!result.ok) return failChangePassword(result, 'error')
    redirect(303, locals.user!.isAdmin ? '/admin' : '/')
  }
}
