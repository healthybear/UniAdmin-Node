/**
 * 设备类型字面量类型
 */
export type DeviceType = 'ios' | 'android' | 'web' | 'miniprogram';

/**
 * 将字符串设备类型映射为标准设备类型
 */
export function mapDeviceType(deviceType: string): DeviceType {
  const typeMap: Record<string, DeviceType> = {
    'ios': 'ios',
    'android': 'android',
    'web': 'web',
    'miniprogram': 'miniprogram',
  };

  const normalized = deviceType.toLowerCase();
  return typeMap[normalized] || 'web';
}
