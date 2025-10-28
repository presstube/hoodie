# Prime Directive: Coding Style & Best Practices

## Core Principles

### Code Style Preferences

1. **Functional Programming**
   - Prefer pure functions over classes
   - Single responsibility per function
   - Avoid side effects where possible

2. **Immutable State**
   - Prefer immutable data structures
   - Use `const` by default
   - Avoid mutating passed parameters

3. **Unidirectional Data Flow**
   - Data flows one way through the application
   - Parent components pass data down
   - Child components return results or callbacks up

4. **File Size**
   - Target under 80 lines of code per file where possible
   - Break large files into smaller, focused modules
   - Each file should have a single clear purpose

5. **Minimal Libraries**
   - Use vanilla JavaScript where practical
   - Only add libraries when they provide clear value
   - Prefer ES6 modules and native browser APIs

## Code Organization

### Module Structure

```javascript
// Module Name
// Brief description of purpose

// Pure functions first
const helperFunction = (input) => {
  // Implementation
};

// Main initialization/export last
const init = (config) => {
  // Setup
  return api;
};

export { init };
```

### Module Communication

- Modules export a simple API (usually just `init`)
- Configuration passed as objects
- Return functions or objects for external control
- Use callbacks for updates/events

### File Organization

```
/project-root
  /plans             # Implementation plans and design docs
  prime-directive.md # This file
  index.html         # Entry point
  main.js            # Composition layer
  module-name.js     # Feature modules
  /assets            # Static assets
```

## Best Practices

### Naming Conventions

- **Functions**: `camelCase`, verb-first (`createScene`, `loadTexture`)
- **Constants**: `UPPER_SNAKE_CASE` for true constants, `camelCase` for config
- **Variables**: `camelCase`, descriptive names
- **Files**: `kebab-case.js` for modules

### Function Design

- Pure functions when possible
- Single responsibility
- Clear input/output
- Minimal side effects
- Return values over mutations

### Configuration

- Centralize configuration in main.js
- Pass config objects to modules
- Use destructuring for clarity
- Provide sensible defaults

### Error Handling

- Validate inputs at module boundaries
- Log errors with context
- Fail gracefully when possible
- Return null/undefined for optional failures

### Comments

- Use comments for "why", not "what"
- Document complex algorithms
- Module-level comments for purpose
- Inline comments sparingly

## Three.js Specific

### Scene Management

- Create pure functions for scene components
- Separate creation from initialization
- Return objects/functions for control
- Clean separation of concerns

### Performance

- Minimize scene graph changes
- Reuse materials/geometries
- Update textures only when needed
- Use `requestAnimationFrame` for animations

### Textures

- Use `CanvasTexture` for dynamic content
- Set `needsUpdate` flag after changes
- Configure wrapping/repeat at creation
- Dispose unused textures

## Canvas/Drawing

### Coordinate Mapping

- Always map display coords to canvas coords
- Account for CSS scaling
- Use native canvas resolution for quality

### Drawing Operations

- Batch operations when possible
- Clear/redraw vs. incremental updates
- Consider canvas size for performance

## Module Patterns

### Initialization Pattern

```javascript
const init = async (config) => {
  // Validate config
  // Setup resources
  // Return API
  return {
    method1: () => {},
    method2: () => {},
  };
};
```

### Composition Pattern

```javascript
// main.js orchestrates
const init = async () => {
  const module1 = await Module1.init(config1);
  const module2 = await Module2.init({
    ...config2,
    dependency: module1.resource,
  });
  module1.connect(module2.handler);
};
```

## Testing Philosophy

- Code should be easy to reason about
- Pure functions are easy to test
- Modules should be independently testable
- Configuration makes testing flexible

## When to Break Rules

These are guidelines, not laws. Break them when:
- The alternative is clearly simpler
- Performance requires it
- External APIs demand it
- The code is more readable

Always prioritize:
1. Correctness
2. Simplicity
3. Readability
4. Performance (in that order)

