export function SignedOut() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-2xl font-semibold">You're signed out</h1>
      <p className="text-gray-600 dark:text-gray-300">Anything you logged is saved on this device and will send after you sign in.</p>
      <button
        type="button"
        onClick={() => location.assign('/')}
        className="min-h-11 rounded-xl bg-blue-600 px-6 font-medium text-white"
      >
        Sign in
      </button>
    </main>
  );
}
