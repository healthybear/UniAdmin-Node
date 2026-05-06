import { smsService } from '../../src/shared/auth/services/sms.service';
import { redisManager } from '../../src/shared/redis';

describe('SMSService', () => {
  beforeAll(async () => {
    await redisManager.connect();
  });

  afterAll(async () => {
    await redisManager.disconnect();
  });

  afterEach(async () => {
    const client = redisManager.getClient();
    const keys = await client.keys('uni-admin:sms:*');
    if (keys.length > 0) {
      await client.del(...keys);
    }
  });

  describe('generateCode', () => {
    it('应该生成 6 位数字验证码', () => {
      const code = (smsService as any).generateCode();
      expect(code).toMatch(/^\d{6}$/);
    });
  });

  describe('sendVerificationCode', () => {
    it('应该发送验证码并存储到 Redis', async () => {
      const phone = '13800138000';

      await smsService.sendVerificationCode(phone);

      const storedCode = await (smsService as any).getCode(phone);
      expect(storedCode).toBeTruthy();
      expect(storedCode.code).toMatch(/^\d{6}$/);
    });

    it('应该拒绝频繁发送', async () => {
      const phone = '13800138001';

      await smsService.sendVerificationCode(phone);

      await expect(
        smsService.sendVerificationCode(phone)
      ).rejects.toThrow();
    });
  });

  describe('verifyCode', () => {
    it('应该验证正确的验证码', async () => {
      const phone = '13800138002';

      await smsService.sendVerificationCode(phone);
      const storedData = await (smsService as any).getCode(phone);

      const result = await smsService.verifyCode(phone, storedData.code);
      expect(result).toBe(true);
    });

    it('应该拒绝错误的验证码', async () => {
      const phone = '13800138003';

      await smsService.sendVerificationCode(phone);

      const result = await smsService.verifyCode(phone, '000000');
      expect(result).toBe(false);
    });

    it('应该拒绝过期的验证码', async () => {
      const phone = '13800138004';

      const code = '123456';
      await (smsService as any).storeCode(phone, code);

      await new Promise(resolve => setTimeout(resolve, 6000));

      const result = await smsService.verifyCode(phone, code);
      expect(result).toBe(false);
    }, 10000);
  });

  describe('isRateLimited', () => {
    it('应该检测发送频率限制', async () => {
      const phone = '13800138005';

      const isLimited1 = await (smsService as any).isRateLimited(phone);
      expect(isLimited1).toBe(false);

      await smsService.sendVerificationCode(phone);

      const isLimited2 = await (smsService as any).isRateLimited(phone);
      expect(isLimited2).toBe(true);
    });
  });
});
