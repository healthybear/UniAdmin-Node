import { jwtService } from '../../src/shared/auth/services/jwt.service';
import { redisManager } from '../../src/shared/redis';

describe('JWTService', () => {
  beforeAll(async () => {
    await redisManager.connect();
  });

  afterAll(async () => {
    await redisManager.disconnect();
  });

  describe('generateTokenPair', () => {
    it('应该生成 access token 和 refresh token', async () => {
      const userId = 'test-user-id';
      const deviceInfo = {
        platform: 'ios',
        deviceName: 'iPhone 13',
        appVersion: '1.0.0',
      };

      const result = await jwtService.generateTokenPair(userId, deviceInfo);

      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('refreshToken');
      expect(result).toHaveProperty('deviceId');
      expect(typeof result.accessToken).toBe('string');
      expect(typeof result.refreshToken).toBe('string');
    });
  });

  describe('verifyAccessToken', () => {
    it('应该验证有效的 access token', async () => {
      const userId = 'test-user-id';
      const deviceInfo = {
        platform: 'ios',
        deviceName: 'iPhone 13',
        appVersion: '1.0.0',
      };

      const { accessToken } = await jwtService.generateTokenPair(userId, deviceInfo);
      const payload = jwtService.verifyAccessToken(accessToken);

      expect(payload).toHaveProperty('userId', userId);
      expect(payload).toHaveProperty('type', 'access');
    });

    it('应该拒绝无效的 access token', () => {
      expect(() => {
        jwtService.verifyAccessToken('invalid-token');
      }).toThrow();
    });
  });

  describe('verifyRefreshToken', () => {
    it('应该验证有效的 refresh token', async () => {
      const userId = 'test-user-id';
      const deviceInfo = {
        platform: 'ios',
        deviceName: 'iPhone 13',
        appVersion: '1.0.0',
      };

      const { refreshToken, deviceId } = await jwtService.generateTokenPair(userId, deviceInfo);
      const payload = await jwtService.verifyRefreshToken(refreshToken);

      expect(payload).toHaveProperty('userId', userId);
      expect(payload).toHaveProperty('deviceId', deviceId);
    });

    it('应该拒绝无效的 refresh token', async () => {
      await expect(
        jwtService.verifyRefreshToken('invalid-token')
      ).rejects.toThrow();
    });
  });

  describe('revokeRefreshToken', () => {
    it('应该撤销 refresh token', async () => {
      const userId = 'test-user-id';
      const deviceInfo = {
        platform: 'ios',
        deviceName: 'iPhone 13',
        appVersion: '1.0.0',
      };

      const { refreshToken, deviceId } = await jwtService.generateTokenPair(userId, deviceInfo);

      await jwtService.revokeRefreshToken(userId, deviceId);

      await expect(
        jwtService.verifyRefreshToken(refreshToken)
      ).rejects.toThrow();
    });
  });

  describe('getUserDevices', () => {
    it('应该获取用户的所有设备', async () => {
      const userId = 'test-user-id-2';
      const deviceInfo1 = {
        platform: 'ios',
        deviceName: 'iPhone 13',
        appVersion: '1.0.0',
      };
      const deviceInfo2 = {
        platform: 'android',
        deviceName: 'Samsung S21',
        appVersion: '1.0.0',
      };

      await jwtService.generateTokenPair(userId, deviceInfo1);
      await jwtService.generateTokenPair(userId, deviceInfo2);

      const devices = await jwtService.getUserDevices(userId);

      expect(devices.length).toBeGreaterThanOrEqual(2);
      expect(devices[0]).toHaveProperty('deviceId');
      expect(devices[0]).toHaveProperty('deviceInfo');
    });
  });
});
