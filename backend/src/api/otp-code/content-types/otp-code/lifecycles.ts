import { prepareOtpForStorage } from '../../../../utils/otp';

export default {
  async beforeCreate(event: {
    params: { data: Record<string, unknown> };
  }) {
    prepareOtpForStorage(event.params.data);
  },
};
