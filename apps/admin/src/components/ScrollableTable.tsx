import type { ReactNode } from 'react';
import { Box, Text } from '@chakra-ui/react';

export function ScrollableTable({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Box minW="0">
      <Text display={{ base: 'block', md: 'none' }} color="textSecondary" fontSize="12px" mb="8px">표를 좌우로 밀어 더 보기 →</Text>
      <Box overflowX="auto" maxW="100%" tabIndex={0} role="region" aria-label={label}>
        {children}
      </Box>
    </Box>
  );
}
