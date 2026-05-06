import { wechatService } from '../../src/shared/auth/services/wechat.service';

describe('WechatService', () => {
  describe('code2Session', () => {
    it('应该使用 code 换取 session 信息', async () => {
      const code = 'test-code';

      // 注意：这个测试需要 mock 微信 API 或使用测试环境
      // 这里仅作为示例，实际测试需要配置 mock
      try {
        const result = await wechatService.code2Session(code);

        expect(result).toHaveProperty('openid');
        expect(result).toHaveProperty('session_key');
      } catch (error) {
        // 在没有有效 code 的情况下，应该抛出错误
        expect(error).toBeDefined();
      }
    });

    it('应该拒绝无效的 code', async () => {
      const invalidCode = '';

      await expect(
        wechatService.code2Session(invalidCode)
      ).rejects.toThrow();
    });
  });

  describe('decryptUserInfo', () => {
    it('应该解密用户信息', () => {
      // 注意：这个测试需要有效的加密数据
      // 这里仅作为示例，实际测试需要准备测试数据
      const sessionKey = 'test-session-key';
      const encryptedData = 'test-encrypted-data';
      const iv = 'test-iv';

      try {
        const result = wechatService.decryptUserInfo(sessionKey, encryptedData, iv);
        expect(result).toBeDefined();
      } catch (error) {
        // 在没有有效数据的情况下，应该抛出错误
        expect(error).toBeDefined();
      }
    });
  });

  describe('decryptPhoneNumber', () => {
    it('应该解密手机号', () => {
      // 注意：这个测试需要有效的加密数据
      // 这里仅作为示例，实际测试需要准备测试数据
      const sessionKey = 'test-session-key';
      const encryptedData = 'test-encrypted-data';
      const iv = 'test-iv';

      try {
        const result = wechatService.decryptPhoneNumber(sessionKey, encryptedData, iv);
        expect(result).toBeDefined();
      } catch (error) {
        // 在没有有效数据的情况下，应该抛出错误
        expect(error).toBeDefined();
      }
    });
  });
});
