// This script configures the PDF.js worker
// It should be imported in the main.ts or app.module.ts file

// Instead of using import statements (which require a module), use the global pdfjsLib
// which should be available after pdf.min.js is loaded
(function() {
  // Make sure pdfjsLib is loaded
  if (typeof pdfjsLib !== 'undefined') {
    // Set the worker source path to the compiled worker from node_modules
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'assets/js/pdf.worker.min.js';
    console.log('PDF.js worker source set successfully');
  } else {
    console.error('pdfjsLib is not loaded. Make sure pdf.min.js is loaded before this script.');
  }
})(); 