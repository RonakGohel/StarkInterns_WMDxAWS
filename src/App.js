import { withAuthenticator } from '@aws-amplify/ui-react';
import '@aws-amplify/ui-react/styles.css';
import RoleRouter from './RoleRouter';

function App({ signOut, user }) {
  return (
    <div>
      <button onClick={signOut}>Sign out</button>
      <RoleRouter />
    </div>
  );
}

export default withAuthenticator(App);
