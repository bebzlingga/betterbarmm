/* What the sites get when they import this package. The index holds all seven Acts, 12 MB of JSON, and one browser
   component importing it for a peso sign once sent the lot to every phone. With this line such an import fails the
   build; a browser component takes `@betterbarmm/budget-data/format` instead. Bun's scripts get the index itself. */
import 'server-only'

export * from './index'
