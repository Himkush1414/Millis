import { Redirect } from 'expo-router';

/** Developer route. The require sits behind __DEV__, so production bundles leave the screen out. */
// eslint-disable-next-line @typescript-eslint/no-require-imports
export default __DEV__ ? require('@/dev/AuditionScreen').default : () => <Redirect href="/menu" />;
