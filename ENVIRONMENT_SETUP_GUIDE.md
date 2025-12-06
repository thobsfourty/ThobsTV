# Environment Setup Guide - Android Emulator

## Current Status
✅ All code implementation complete (Tasks 1-18)
✅ All test files created and ready
❌ Node.js not installed - required to run tests

## Step-by-Step Setup Instructions

### Step 1: Install Node.js

1. **Download Node.js**
   - Visit: https://nodejs.org/
   - Download the **LTS version** (Long Term Support) - currently v20.x or v18.x
   - Choose the **Windows Installer (.msi)** for 64-bit

2. **Run the Installer**
   - Double-click the downloaded `.msi` file
   - Click "Next" through the installation wizard
   - **Important**: Make sure "Add to PATH" is checked (it's checked by default)
   - Complete the installation

3. **Verify Installation**
   - Open a **NEW** Command Prompt or PowerShell window
   - Run these commands:
   ```bash
   node --version
   # Should show: v20.x.x or v18.x.x
   
   npm --version
   # Should show: 10.x.x or 9.x.x
   ```

### Step 2: Install Project Dependencies

Once Node.js is installed, navigate to your project directory and run:

```bash
npm install
```

This will install all required packages:
- ✅ Jest (test runner)
- ✅ TypeScript compiler
- ✅ fast-check (property-based testing)
- ✅ Electron (UI framework)
- ✅ Webpack (bundler)
- ✅ All type definitions

**Expected output:**
```
added 500+ packages in 30s
```

### Step 3: Run the Test Suite

After dependencies are installed, run:

```bash
npm test
```

This will execute all tests including:
- Unit tests for all components
- Property-based tests
- Integration tests

**Expected output:**
```
PASS src/models/__tests__/serialization.test.ts
PASS src/utils/__tests__/SystemRequirementsChecker.test.ts
PASS src/virtualization-manager/__tests__/VirtualizationManager.test.ts
...
Test Suites: X passed, X total
Tests:       X passed, X total
```

### Step 4: Build the Project (Optional)

To compile TypeScript and build the project:

```bash
npm run build
```

This creates the `dist/` directory with compiled JavaScript files.

## Troubleshooting

### Issue: "npm is not recognized"

**Solution:** 
- Close and reopen your terminal/PowerShell window
- Node.js needs to be added to PATH, which requires a new terminal session
- If still not working, restart your computer

### Issue: "Cannot find module" errors during npm install

**Solution:**
```bash
# Clear npm cache
npm cache clean --force

# Delete node_modules if it exists
rmdir /s /q node_modules

# Reinstall
npm install
```

### Issue: Test failures after installation

**Solution:**
1. Check that all dependencies installed correctly:
   ```bash
   npm list --depth=0
   ```

2. Rebuild the project:
   ```bash
   npm run build
   ```

3. Run tests again:
   ```bash
   npm test
   ```

## What Tests Will Run

Once the environment is set up, the test suite will validate:

### Core Components (Tasks 1-4)
- ✅ Data model serialization/deserialization
- ✅ System requirements validation
- ✅ Virtualization manager lifecycle
- ✅ Graphics rendering pipeline

### Integration Layer (Tasks 5-7)
- ✅ Host-guest file transfers
- ✅ Package installation and management
- ✅ Home screen layout management

### Android System (Tasks 8-9)
- ✅ Settings persistence
- ✅ Preference engine and suggestions

### Advanced Features (Tasks 11-15)
- ✅ Play Store integration
- ✅ TV input handling
- ✅ Application lifecycle management
- ✅ Crash recovery and isolation

### UI & Deployment (Tasks 16-18)
- ✅ Emulator window management
- ✅ Component integration
- ✅ Installer functionality

## Next Steps After Setup

1. **Run tests**: `npm test`
2. **Check coverage**: `npm run test:coverage`
3. **Build project**: `npm run build`
4. **Review results**: Check for any failing tests

## Quick Reference Commands

```bash
# Install dependencies
npm install

# Run all tests
npm test

# Run tests in watch mode (auto-rerun on changes)
npm run test:watch

# Generate coverage report
npm run test:coverage

# Build the project
npm run build

# Build and watch for changes
npm run build:watch
```

## System Requirements

- **OS**: Windows 10/11 (64-bit) ✅
- **Node.js**: v18 or higher ❌ (needs installation)
- **RAM**: 8GB minimum recommended
- **Storage**: 20GB free space for development

## Support

If you encounter any issues during setup:
1. Check the error message carefully
2. Verify Node.js is properly installed: `node --version`
3. Ensure you're in the correct project directory
4. Try clearing npm cache: `npm cache clean --force`

---

**Ready to proceed?** Install Node.js from https://nodejs.org/ and then run `npm install` in this directory.
