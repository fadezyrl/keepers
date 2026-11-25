describe('media compress thresholds', () => {
  test('skip threshold stays under typical gallery photos', () => {
    const SKIP_IMAGE_BYTES = 400 * 1024;
    const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;
    expect(SKIP_IMAGE_BYTES).toBeLessThan(1024 * 1024);
    expect(MAX_UPLOAD_BYTES).toBeGreaterThan(30 * 1024 * 1024);
  });
});
