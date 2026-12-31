'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { useApolloClient, useMutation } from '@apollo/client/react';
import {
  Box,
  Button,
  Field,
  Flex,
  Heading,
  Input,
  Stack,
  Text,
} from '@chakra-ui/react';
import { LoginDocument, RegisterDocument } from '@/src/gql/graphql';
import { AppIcon } from '@/src/components/AppIcon';

export default function LoginPage() {
  const router = useRouter();
  const client = useApolloClient();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [login, loginState] = useMutation(LoginDocument);
  const [register, registerState] = useMutation(RegisterDocument);
  const busy = loginState.loading || registerState.loading;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setErr('');
    try {
      if (mode === 'login') {
        await login({ variables: { input: { email, password } } });
      } else {
        await register({ variables: { input: { email, password } } });
      }
      await client.clearStore();
      router.replace('/');
    } catch (e) {
      setErr(e instanceof Error ? e.message : '요청에 실패했습니다.');
    }
  }

  return (
    <Flex minH="100vh" bg="#F7F7F5" direction="column" className="auth-background">
      <Flex as="main" flex="1" direction="column" align="center" justify="center" px="20px" py={{ base: '48px', md: '72px' }}>
        <Box w="100%" maxW="440px">
          <Flex align="center" justify="center" gap="12px" mb="30px"><Image src="/brand/glowup-rizz-logo.svg" alt="Glow Up Rizz" width={84} height={48} priority style={{ filter: 'invert(1)', display: 'block' }} /><Text color="textSecondary" fontSize="15px" fontWeight="700" letterSpacing="0.02em">CRM</Text></Flex>
          <Box bg="white" border="1px solid #ECECEF" borderRadius="12px" boxShadow="0 1px 8px rgba(17,17,19,.04)" p={{ base: '24px', md: '32px' }}>
            <Heading textAlign="center" fontSize="20px" lineHeight="1.3" color="navy.700" fontWeight="700" mb="8px">{mode === 'login' ? '다시 오셨네요!' : '계정 만들기'}</Heading>
            <Text textAlign="center" color="textSecondary" fontSize="14px" mb="32px">{mode === 'login' ? '운영자 계정으로 로그인해 주세요.' : '캠페인을 관리할 계정을 만들어 주세요.'}</Text>
            <form onSubmit={onSubmit}>
              <Stack gap="20px">
                <Field.Root required>
                  <Field.Label color="navy.700" fontWeight="600" fontSize="14px">이메일</Field.Label>
                  <Box position="relative" w="100%"><Box position="absolute" zIndex="1" left="13px" top="50%" transform="translateY(-50%)" color="textSecondary" lineHeight="0" pointerEvents="none"><AppIcon name="user" width="17" height="17" /></Box><Input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="이메일 입력" h="42px" pl="40px" borderRadius="field" bg="white" borderColor="#E5E5E9" _focus={{ borderColor: '#111113', boxShadow: '0 0 0 1px #111113' }} /></Box>
                </Field.Root>
                <Field.Root required>
                  <Field.Label color="navy.700" fontWeight="600" fontSize="14px">비밀번호</Field.Label>
                  <Box position="relative" w="100%"><Box position="absolute" zIndex="1" left="13px" top="50%" transform="translateY(-50%)" color="textSecondary" lineHeight="0" pointerEvents="none"><AppIcon name="lock" width="17" height="17" /></Box><Input type={showPassword ? 'text' : 'password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="8자 이상 입력" minLength={8} h="42px" pl="40px" pr="42px" borderRadius="field" bg="white" borderColor="#E5E5E9" _focus={{ borderColor: '#111113', boxShadow: '0 0 0 1px #111113' }} /><button type="button" aria-label={showPassword ? '비밀번호 숨기기' : '비밀번호 보기'} onClick={() => setShowPassword(!showPassword)} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', color: '#777780', lineHeight: 0 }}><AppIcon name="eye" width="18" height="18" /></button></Box>
                </Field.Root>
                {err && <Text role="alert" color="navy.700" fontSize="14px" fontWeight="500">{err}</Text>}
                <Button type="submit" loading={busy} h="42px" borderRadius="button" bg="#111113" color="white" fontWeight="700" _hover={{ bg: '#333338' }}>{mode === 'login' ? '로그인' : '가입하기'}</Button>
              </Stack>
            </form>
            <Text mt="30px" textAlign="center" fontSize="14px" color="textSecondary">{mode === 'login' ? '계정이 없으신가요? ' : '이미 계정이 있으신가요? '}<Text as="button" color="navy.700" fontWeight="700" textDecoration="underline" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setErr(''); setShowPassword(false); }}>{mode === 'login' ? '계정 만들기' : '로그인'}</Text></Text>
          </Box>
        </Box>
      </Flex>
      <Box as="footer" px="24px" pb="28px" textAlign="center"><Text color="textSecondary" fontSize="13px">© Glow Up Rizz</Text></Box>
    </Flex>
  );
}
