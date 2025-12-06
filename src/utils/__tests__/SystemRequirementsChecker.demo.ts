/**
 * Demonstration of SystemRequirementsChecker functionality
 * This file shows how the system requirements validation works
 */

import { SystemRequirementsChecker } from '../SystemRequirementsChecker';
import { SystemRequirements } from '../../models';

// Example 1: Get system information
console.log('=== System Information ===');
console.log(SystemRequirementsChecker.getSystemSummary());
console.log();

// Example 2: Check requirements that should pass
console.log('=== Example 1: Valid Requirements ===');
const validRequirements: SystemRequirements = {
  minCpuCores: 2,
  minMemoryMB: 4096,
  minStorageMB: 10000,
  requiresGPU: false,
  supportedOS: ['win32']
};

const validResult = SystemRequirementsChecker.checkRequirements(validRequirements);
console.log('Requirements met:', validResult.met);
console.log('Missing requirements:', validResult.missingRequirements);
console.log();

// Example 3: Check requirements that should fail
console.log('=== Example 2: Invalid Requirements (Too High) ===');
const invalidRequirements: SystemRequirements = {
  minCpuCores: 999,
  minMemoryMB: 999999,
  minStorageMB: 999999999,
  requiresGPU: true,
  supportedOS: ['win32']
};

const invalidResult = SystemRequirementsChecker.checkRequirements(invalidRequirements);
console.log('Requirements met:', invalidResult.met);
console.log('Missing requirements:');
invalidResult.missingRequirements.forEach(req => console.log('  -', req));
console.log();
console.log('Error message:');
console.log(invalidResult.errorMessage);
console.log();

// Example 4: Validate or throw
console.log('=== Example 3: ValidateOrThrow ===');
try {
  SystemRequirementsChecker.validateOrThrow(validRequirements);
  console.log('✓ Valid requirements passed validation');
} catch (error) {
  console.log('✗ Validation failed:', error);
}

try {
  SystemRequirementsChecker.validateOrThrow(invalidRequirements);
  console.log('✓ Invalid requirements passed validation (unexpected!)');
} catch (error) {
  console.log('✓ Invalid requirements correctly rejected');
  console.log('Error:', (error as Error).message);
}
