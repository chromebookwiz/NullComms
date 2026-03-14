import * as openpgp from 'openpgp';

export const PGPService = {
  /**
   * Generates a new PGP key pair for a user.
   * @param {string} name - Username
   * @param {string} email - User email
   */
  async generateKeyPair(name, email) {
    const userId = email ? { name, email } : { name };

    const { privateKey, publicKey, revokationCertificate } = await openpgp.generateKey({
      type: 'ecc', // ECC is much faster than RSA 4096
      curve: 'curve25519',
      userIDs: [userId],
    });
    return { privateKey, publicKey, revokationCertificate };
  },

  /**
   * Signs a message using the user's private key.
   */
  async signMessage(content, privateKeyArmored) {
    const privateKey = await openpgp.readPrivateKey({ armoredKey: privateKeyArmored });
    const message = await openpgp.createCleartextMessage({ text: content });
    const cleartextMessage = await openpgp.sign({
      message,
      signingKeys: privateKey,
    });
    return cleartextMessage;
  },

  /**
   * Encrypts and signs a message for a recipient.
   */
  async encryptAndSign(content, privateKeyArmored, recipientPublicKeyArmored) {
    const privateKey = await openpgp.readPrivateKey({ armoredKey: privateKeyArmored });
    const publicKey = await openpgp.readKey({ armoredKey: recipientPublicKeyArmored });
    
    const message = await openpgp.createMessage({ text: content });
    const encrypted = await openpgp.encrypt({
      message,
      encryptionKeys: publicKey,
      signingKeys: privateKey,
    });
    return encrypted;
  },

  /**
   * Decrypts and verifies a message.
   */
  async decryptAndVerify(encryptedArmored, publicKeyArmored, privateKeyArmored) {
    const privateKey = await openpgp.readPrivateKey({ armoredKey: privateKeyArmored });
    const publicKey = await openpgp.readKey({ armoredKey: publicKeyArmored });
    
    const message = await openpgp.readMessage({ armoredMessage: encryptedArmored });
    const { data: decrypted, signatures } = await openpgp.decrypt({
      message,
      decryptionKeys: privateKey,
      verificationKeys: publicKey,
    });
    
    return {
      content: decrypted,
      verified: await signatures[0].verified,
    };
  }
};
