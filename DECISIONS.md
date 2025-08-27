# Technical Decisions

## Framework and Language Choice

**Decision**: Fastify + TypeScript

**Rationale**:
- **Fastify**: Higher performance than Express, built-in validation with JSON Schema, better async/await support, and excellent TypeScript integration
- **TypeScript**: Type safety for complex data transformations, better IDE support, and easier refactoring as the service grows
- **Alternative considered**: Express + JavaScript (more familiar but less performant and type-safe)

**Dependencies**:
- `fastify` - Web framework
- `@fastify/mongodb` - MongoDB integration
- `typescript` - Type checking
- `@types/node` - Node.js types
- `ts-node` - Development execution
- `jest` - Testing framework
- `@types/jest` - Jest types

**Project Structure**:
```
src/
  models/        # Data models and schemas
  modules/       # Pipeline modules (translation, extraction, etc.)
  repositories/  # Data access layer
  routes/        # API endpoints
  services/      # Business logic orchestration
  utils/         # Utilities and helpers
  config/        # Configuration management
tests/
  unit/          # Unit tests
  integration/   # Integration tests
data/
  gazetteer/     # Place data
  themes/        # Theme dictionaries
```
