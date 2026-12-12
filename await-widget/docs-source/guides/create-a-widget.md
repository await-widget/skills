# Create A Widget

For a new workspace, copy `package.json`, `tsconfig.json`, and `xo.config.js` from the skill's `examples/` directory. Run `npm install` in the new workspace. Keep the project's existing setup when editing a widget.

Create a widget folder with an `index.tsx` file. Import view components from `await` and register the view with `Await.define`.

```tsx
import {Text} from 'await';

function widget() {
	return <Text value='Hello, Await'/>;
}

Await.define({widget});
```

Use the installed runtime declarations to check unfamiliar APIs. The supplied `npm test` script runs XO with automatic fixes and then checks TypeScript. For a read-only type check, run `npx tsc --noEmit`. If you omit XO, remove its dependency and change the test script to `tsc --noEmit`.

To verify the rendered result, follow the [connection guide](connection.md) and inspect the requested widget size in Await.
