import 'fake-indexeddb/auto';
import { render, screen } from '@testing-library/react';
import { it, expect } from 'vitest';
import { SignedOutError } from './lib/api';
import { AppRoot } from './router';

it('lands on the sign-in screen when the API says signed out', async () => {
  const api = {
    get: async () => { throw new SignedOutError(); },
    post: async () => { throw new SignedOutError(); },
    send: async () => { throw new SignedOutError(); },
  };
  render(<AppRoot api={api} memory={['/']} />);
  expect(await screen.findByText("You're signed out")).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Sign in' })).toBeInTheDocument();
});
