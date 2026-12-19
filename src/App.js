import { withAuthenticator } from '@aws-amplify/ui-react';
import '@aws-amplify/ui-react/styles.css';
import RoleRouter from './RoleRouter';

function App() {
  return <RoleRouter />;
}

export default withAuthenticator(App);
