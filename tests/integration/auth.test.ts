import request from 'supertest';
import { app } from '../../src/app';
import { redisManager } from '../../src/shared/redis';
import { databaseManager } from '../../src/shared/database/DatabaseManager';
import { User } from '../../src/shared/models/User';

describe('Authentication API', () => {
  let server: any;

  beforeAll(async () => {
    await redisManager.connect();
    await databaseManager.connect();
  });

  afterAll(async () => {
    await User.deleteMany({});
    await redisManager.disconnect();
    await databaseManager.disconnect();
  });

  describe('POST /api/auth/send-code', () => {
    it('应该发送验证码', async () => {
      const response = await request(app)
        .post('/api/auth/send-code')
        .send({ phone: '13800138000' });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('expiresIn');
    });

    it('应该拒绝无效的手机号', async () => {
      const response = await request(app)
        .post('/api/auth/send-code')
        .send({ phone: 'invalid-phone' });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it('应该拒绝频繁发送', async () => {
      const phone = '13800138001';

      await request(app)
        .post('/api/auth/send-code')
        .send({ phone });

      const response = await request(app)
        .post('/api/auth/send-code')
        .send({ phone });

      expect(response.status).toBe(429);
      expect(response.body.success).toBe(false);
    });
  });

  describe('POST /api/auth/login/phone', () => {
    it('应该使用手机号和验证码登录', async () => {
      const phone = '13800138002';

      await request(app)
        .post('/api/auth/send-code')
        .send({ phone });

      const response = await request(app)
        .post('/api/auth/login/phone')
        .send({
          phone,
          code: '123456',
          deviceInfo: {
            platform: 'ios',
            deviceName: 'iPhone 13',
            appVersion: '1.0.0',
          },
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('accessToken');
      expect(response.body.data).toHaveProperty('refreshToken');
      expect(response.body.data).toHaveProperty('user');
    });

    it('应该拒绝错误的验证码', async () => {
      const phone = '13800138003';

      await request(app)
        .post('/api/auth/send-code')
        .send({ phone });

      const response = await request(app)
        .post('/api/auth/login/phone')
        .send({
          phone,
          code: '000000',
          deviceInfo: {
            platform: 'ios',
            deviceName: 'iPhone 13',
            appVersion: '1.0.0',
          },
        });

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });
  });

  describe('POST /api/auth/refresh', () => {
    it('应该刷新 access token', async () => {
      const phone = '13800138004';

      await request(app)
        .post('/api/auth/send-code')
        .send({ phone });

      const loginResponse = await request(app)
        .post('/api/auth/login/phone')
        .send({
          phone,
          code: '123456',
          deviceInfo: {
            platform: 'ios',
            deviceName: 'iPhone 13',
            appVersion: '1.0.0',
          },
        });

      const { refreshToken } = loginResponse.body.data;

      const response = await request(app)
        .post('/api/auth/refresh')
        .send({ refreshToken });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('accessToken');
    });

    it('应该拒绝无效的 refresh token', async () => {
      const response = await request(app)
        .post('/api/auth/refresh')
        .send({ refreshToken: 'invalid-token' });

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });
  });

  describe('POST /api/auth/logout', () => {
    it('应该登出并撤销 refresh token', async () => {
      const phone = '13800138005';

      await request(app)
        .post('/api/auth/send-code')
        .send({ phone });

      const loginResponse = await request(app)
        .post('/api/auth/login/phone')
        .send({
          phone,
          code: '123456',
          deviceInfo: {
            platform: 'ios',
            deviceName: 'iPhone 13',
            appVersion: '1.0.0',
          },
        });

      const { accessToken, refreshToken } = loginResponse.body.data;

      const response = await request(app)
        .post('/api/auth/logout')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ refreshToken });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);

      const refreshResponse = await request(app)
        .post('/api/auth/refresh')
        .send({ refreshToken });

      expect(refreshResponse.status).toBe(401);
    });
  });

  describe('GET /api/auth/me', () => {
    it('应该获取当前用户信息', async () => {
      const phone = '13800138006';

      await request(app)
        .post('/api/auth/send-code')
        .send({ phone });

      const loginResponse = await request(app)
        .post('/api/auth/login/phone')
        .send({
          phone,
          code: '123456',
          deviceInfo: {
            platform: 'ios',
            deviceName: 'iPhone 13',
            appVersion: '1.0.0',
          },
        });

      const { accessToken } = loginResponse.body.data;

      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('user');
      expect(response.body.data.user).toHaveProperty('phone');
    });

    it('应该拒绝未认证的请求', async () => {
      const response = await request(app)
        .get('/api/auth/me');

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });
  });

  describe('Device Management', () => {
    describe('GET /api/devices', () => {
      it('应该获取用户的所有设备', async () => {
        const phone = '13800138007';

        await request(app)
          .post('/api/auth/send-code')
          .send({ phone });

        const loginResponse = await request(app)
          .post('/api/auth/login/phone')
          .send({
            phone,
            code: '123456',
            deviceInfo: {
              platform: 'ios',
              deviceName: 'iPhone 13',
              appVersion: '1.0.0',
            },
          });

        const { accessToken } = loginResponse.body.data;

        const response = await request(app)
          .get('/api/devices')
          .set('Authorization', `Bearer ${accessToken}`);

        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.data).toHaveProperty('devices');
        expect(Array.isArray(response.body.data.devices)).toBe(true);
      });
    });

    describe('DELETE /api/devices/:deviceId', () => {
      it('应该踢出指定设备', async () => {
        const phone = '13800138008';

        await request(app)
          .post('/api/auth/send-code')
          .send({ phone });

        const loginResponse1 = await request(app)
          .post('/api/auth/login/phone')
          .send({
            phone,
            code: '123456',
            deviceInfo: {
              platform: 'ios',
              deviceName: 'iPhone 13',
              appVersion: '1.0.0',
            },
          });

        const loginResponse2 = await request(app)
          .post('/api/auth/login/phone')
          .send({
            phone,
            code: '123456',
            deviceInfo: {
              platform: 'android',
              deviceName: 'Samsung S21',
              appVersion: '1.0.0',
            },
          });

        const { accessToken: token1 } = loginResponse1.body.data;
        const { accessToken: token2 } = loginResponse2.body.data;

        const devicesResponse = await request(app)
          .get('/api/devices')
          .set('Authorization', `Bearer ${token1}`);

        const deviceId = devicesResponse.body.data.devices[1].deviceId;

        const response = await request(app)
          .delete(`/api/devices/${deviceId}`)
          .set('Authorization', `Bearer ${token1}`);

        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
      });
    });

    describe('DELETE /api/devices', () => {
      it('应该踢出所有其他设备', async () => {
        const phone = '13800138009';

        await request(app)
          .post('/api/auth/send-code')
          .send({ phone });

        await request(app)
          .post('/api/auth/login/phone')
          .send({
            phone,
            code: '123456',
            deviceInfo: {
              platform: 'ios',
              deviceName: 'iPhone 13',
              appVersion: '1.0.0',
            },
          });

        const loginResponse2 = await request(app)
          .post('/api/auth/login/phone')
          .send({
            phone,
            code: '123456',
            deviceInfo: {
              platform: 'android',
              deviceName: 'Samsung S21',
              appVersion: '1.0.0',
            },
          });

        const { accessToken } = loginResponse2.body.data;

        const response = await request(app)
          .delete('/api/devices')
          .set('Authorization', `Bearer ${accessToken}`);

        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);

        const devicesResponse = await request(app)
          .get('/api/devices')
          .set('Authorization', `Bearer ${accessToken}`);

        expect(devicesResponse.body.data.devices.length).toBe(1);
      });
    });
  });
});
