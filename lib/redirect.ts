/** Sends the browser back to a page after a form post. 303 makes it a GET,
 * so a reload doesn't post the form again. The address is relative because
 * the app sits behind Shipyard's proxy and doesn't know its public one. */
export function backTo(page: string): Response {
  return new Response(null, { status: 303, headers: { Location: page } });
}
